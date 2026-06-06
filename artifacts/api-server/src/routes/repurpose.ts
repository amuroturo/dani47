import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  repurposedContentTable,
  generationsTable,
  usersTable,
  REPURPOSE_TARGETS,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

interface RepurposedVersion {
  targetPlatform: string;
  hook: string;
  content: string;
  caption: string;
  hashtags: string[];
  cta: string;
  platformNotes: string;
}

async function repurposeContent(
  sourcePlatform: string,
  sourceContent: { hook: string; script: string; caption: string; hashtags: string },
): Promise<RepurposedVersion[]> {
  const prompt = `Take the following ${sourcePlatform} content and repurpose it for ALL of these platforms:
1. Instagram Reel
2. YouTube Short
3. LinkedIn Post
4. Facebook Post
5. X (Twitter) Thread

Source content:
Hook: ${sourceContent.hook}
Script: ${sourceContent.script}
Caption: ${sourceContent.caption}
Hashtags: ${sourceContent.hashtags}

Return ONLY valid JSON array (no markdown):
[
  {
    "targetPlatform": "instagram_reel",
    "hook": "platform-optimized hook",
    "content": "full repurposed content/script",
    "caption": "platform-optimized caption",
    "hashtags": ["hashtag1", "hashtag2"],
    "cta": "call to action",
    "platformNotes": "specific notes about this adaptation"
  }
]

Requirements:
- Adapt tone, length, and format for each platform
- Instagram Reel: visual-first, 15-60 seconds, trending audio reference
- YouTube Short: slightly longer, educational angle, strong CTA
- LinkedIn Post: professional tone, insight-driven, 1300 char max
- Facebook Post: conversational, community-focused, question CTA
- X Thread: punchy, numbered tweets, thread-style with hook tweet`;

  const completion = await requireOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 3000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  let data: RepurposedVersion[];

  try {
    data = JSON.parse(raw);
  } catch {
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Failed to parse repurposed content");
    data = JSON.parse(match[0]);
  }

  return data;
}

// POST /repurpose/:generationId — repurpose a generation for all platforms
router.post("/repurpose/:generationId", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const generationId = parseInt(String(req.params.generationId), 10);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const [generation] = await db
    .select()
    .from(generationsTable)
    .where(eq(generationsTable.id, generationId));

  if (!generation) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  try {
    const versions = await repurposeContent(generation.platform, {
      hook: generation.hook,
      script: generation.script,
      caption: generation.caption,
      hashtags: generation.hashtags,
    });

    const saved = await db
      .insert(repurposedContentTable)
      .values(
        versions.map((v) => ({
          userId: user.id,
          sourceGenerationId: generationId,
          sourcePlatform: generation.platform,
          targetPlatform: v.targetPlatform,
          hook: v.hook,
          content: v.content,
          caption: v.caption,
          hashtags: JSON.stringify(v.hashtags),
          cta: v.cta,
          platformNotes: v.platformNotes,
        })),
      )
      .returning();

    res.json(saved);
  } catch (err) {
    req.log.error({ err }, "Content repurposing failed");
    res.status(500).json({ error: "Content repurposing failed. Please try again." });
  }
});

// GET /repurpose/:generationId — get repurposed versions for a generation
router.get("/repurpose/:generationId", requireAuth, async (req, res): Promise<void> => {
  const generationId = parseInt(String(req.params.generationId), 10);

  const versions = await db
    .select()
    .from(repurposedContentTable)
    .where(eq(repurposedContentTable.sourceGenerationId, generationId))
    .orderBy(repurposedContentTable.targetPlatform);

  res.json(versions);
});

export default router;
