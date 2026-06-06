import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  trendsTable,
  trendKeywordsTable,
  usersTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

interface TrendResult {
  trendingTopics: string[];
  trendingKeywords: Array<{ keyword: string; volume: number; growth: number }>;
  contentIdeas: string[];
  hooks: string[];
  hashtags: string[];
}

async function generateTrends(source: string, category?: string): Promise<TrendResult> {
  const prompt = `As a viral content trend analyst, identify current trending topics and content opportunities.

Source platform: ${source}
${category ? `Category/Niche: ${category}` : ""}

Return ONLY valid JSON with this exact structure (no markdown):
{
  "trendingTopics": ["topic1", "topic2", "topic3", "topic4", "topic5"],
  "trendingKeywords": [
    {"keyword": "keyword1", "volume": 85000, "growth": 45},
    {"keyword": "keyword2", "volume": 62000, "growth": 32}
  ],
  "contentIdeas": ["content idea 1", "content idea 2", "content idea 3", "content idea 4", "content idea 5"],
  "hooks": ["attention-grabbing hook 1", "hook 2", "hook 3", "hook 4", "hook 5"],
  "hashtags": ["hashtag1", "hashtag2", "hashtag3", "hashtag4", "hashtag5", "hashtag6", "hashtag7", "hashtag8", "hashtag9", "hashtag10"]
}

Requirements:
- trendingTopics: 5-10 currently trending topics
- trendingKeywords: 5-10 trending keywords with estimated volume and growth percentage
- contentIdeas: 5-10 actionable content ideas based on trends
- hooks: 5-10 attention-grabbing hooks creators can use
- hashtags: 10-15 trending hashtags (without # prefix)`;

  const completion = await requireOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  let data: TrendResult;

  try {
    data = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Failed to parse trends response");
    data = JSON.parse(match[0]);
  }

  return data;
}

// POST /trends/research — perform trend research
router.post("/trends/research", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { source, category, region } = req.body as {
    source: string;
    category?: string;
    region?: string;
  };

  if (!source) {
    res.status(400).json({ error: "Source platform is required (youtube, google_trends, tiktok)" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  try {
    const trendResult = await generateTrends(source, category);

    const [trend] = await db
      .insert(trendsTable)
      .values({
        userId: user?.id ?? null,
        source,
        category: category ?? null,
        trendingTopics: JSON.stringify(trendResult.trendingTopics),
        trendingKeywords: JSON.stringify(trendResult.trendingKeywords.map((k) => k.keyword)),
        contentIdeas: JSON.stringify(trendResult.contentIdeas),
        hooks: JSON.stringify(trendResult.hooks),
        hashtags: JSON.stringify(trendResult.hashtags),
        region: region ?? "US",
      })
      .returning();

    // Store individual keywords
    if (trendResult.trendingKeywords.length > 0) {
      await db.insert(trendKeywordsTable).values(
        trendResult.trendingKeywords.map((k) => ({
          trendId: trend.id,
          keyword: k.keyword,
          volume: k.volume,
          growth: k.growth,
          source,
        })),
      );
    }

    res.json({
      id: trend.id,
      source,
      category,
      ...trendResult,
    });
  } catch (err) {
    req.log.error({ err }, "Trend research failed");
    res.status(500).json({ error: "Trend research failed. Please try again." });
  }
});

// GET /trends — list past trend research
router.get("/trends", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const trends = await db
    .select()
    .from(trendsTable)
    .where(eq(trendsTable.userId, user.id))
    .orderBy(desc(trendsTable.createdAt))
    .limit(20);

  res.json(trends);
});

// GET /trends/:id — get single trend research
router.get("/trends/:id", async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [trend] = await db
    .select()
    .from(trendsTable)
    .where(eq(trendsTable.id, id));

  if (!trend) {
    res.status(404).json({ error: "Trend not found" });
    return;
  }

  const keywords = await db
    .select()
    .from(trendKeywordsTable)
    .where(eq(trendKeywordsTable.trendId, id));

  res.json({ ...trend, keywordDetails: keywords });
});

export default router;
