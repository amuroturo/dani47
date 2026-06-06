import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import {
  db,
  calendarEntriesTable,
  usersTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

// GET /calendar — get calendar entries for a date range
router.get("/calendar", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { start, end } = req.query;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  let query = db
    .select()
    .from(calendarEntriesTable)
    .where(eq(calendarEntriesTable.userId, user.id))
    .orderBy(calendarEntriesTable.scheduledDate)
    .$dynamic();

  if (start) {
    query = query.where(gte(calendarEntriesTable.scheduledDate, new Date(String(start))));
  }
  if (end) {
    query = query.where(lte(calendarEntriesTable.scheduledDate, new Date(String(end))));
  }

  const entries = await query;
  res.json(entries);
});

// POST /calendar — create a calendar entry
router.post("/calendar", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const body = req.body as {
    title: string;
    platform: string;
    scheduledDate: string;
    topic?: string;
    hook?: string;
    caption?: string;
    cta?: string;
    hashtags?: string[];
    workspaceId?: number;
  };

  if (!body.title || !body.platform || !body.scheduledDate) {
    res.status(400).json({ error: "title, platform, and scheduledDate are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [entry] = await db
    .insert(calendarEntriesTable)
    .values({
      userId: user.id,
      workspaceId: body.workspaceId ?? null,
      title: body.title,
      platform: body.platform,
      scheduledDate: new Date(body.scheduledDate),
      topic: body.topic ?? null,
      hook: body.hook ?? null,
      caption: body.caption ?? null,
      cta: body.cta ?? null,
      hashtags: JSON.stringify(body.hashtags ?? []),
    })
    .returning();

  res.status(201).json(entry);
});

// PATCH /calendar/:id — update a calendar entry (for drag-and-drop reorder)
router.patch("/calendar/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  const updates = req.body as Record<string, unknown>;

  if (updates.scheduledDate) {
    updates.scheduledDate = new Date(updates.scheduledDate as string);
  }
  if (updates.hashtags && Array.isArray(updates.hashtags)) {
    updates.hashtags = JSON.stringify(updates.hashtags);
  }

  const [entry] = await db
    .update(calendarEntriesTable)
    .set(updates)
    .where(eq(calendarEntriesTable.id, id))
    .returning();

  if (!entry) {
    res.status(404).json({ error: "Calendar entry not found" });
    return;
  }

  res.json(entry);
});

// DELETE /calendar/:id — delete a calendar entry
router.delete("/calendar/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [deleted] = await db
    .delete(calendarEntriesTable)
    .where(eq(calendarEntriesTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Calendar entry not found" });
    return;
  }

  res.sendStatus(204);
});

// POST /calendar/generate — AI-generate a content calendar
router.post("/calendar/generate", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { days, platform, niche } = req.body as {
    days: number;
    platform: string;
    niche?: string;
  };

  if (!days || !platform) {
    res.status(400).json({ error: "days (30, 60, or 90) and platform are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const numEntries = Math.min(days, 90);
  const postsPerWeek = 4;
  const totalPosts = Math.ceil((numEntries / 7) * postsPerWeek);

  const prompt = `Generate a ${days}-day content calendar for ${platform}.
${niche ? `Niche: ${niche}` : ""}

Generate exactly ${totalPosts} content entries spread across ${days} days.

Return ONLY valid JSON array (no markdown):
[
  {
    "dayOffset": 0,
    "title": "Post title",
    "topic": "Topic/theme",
    "hook": "Attention-grabbing hook",
    "caption": "Full caption text",
    "cta": "Call to action",
    "hashtags": ["hashtag1", "hashtag2", "hashtag3"]
  }
]

Requirements:
- Spread posts evenly across ${days} days (${postsPerWeek} posts per week)
- dayOffset: days from today (0 = today)
- Each post should be unique and build on the content strategy
- Mix content types: educational, entertaining, promotional, trending`;

  try {
    const completion = await requireOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 4000,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    let entries: Array<{
      dayOffset: number;
      title: string;
      topic: string;
      hook: string;
      caption: string;
      cta: string;
      hashtags: string[];
    }>;

    try {
      entries = JSON.parse(raw);
    } catch {
      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) {
        res.status(500).json({ error: "Failed to parse calendar response" });
        return;
      }
      entries = JSON.parse(match[0]);
    }

    const now = new Date();
    const calendarEntries = entries.map((entry, idx) => {
      const scheduledDate = new Date(now);
      scheduledDate.setDate(scheduledDate.getDate() + entry.dayOffset);
      return {
        userId: user.id,
        title: entry.title,
        platform,
        scheduledDate,
        topic: entry.topic,
        hook: entry.hook,
        caption: entry.caption,
        cta: entry.cta,
        hashtags: JSON.stringify(entry.hashtags),
        sortOrder: idx,
      };
    });

    const saved = await db
      .insert(calendarEntriesTable)
      .values(calendarEntries)
      .returning();

    res.json(saved);
  } catch (err) {
    req.log.error({ err }, "Calendar generation failed");
    res.status(500).json({ error: "Calendar generation failed. Please try again." });
  }
});

export default router;
