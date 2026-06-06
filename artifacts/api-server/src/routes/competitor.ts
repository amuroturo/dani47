import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db,
  competitorAnalysesTable,
  competitorReportsTable,
  usersTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

interface CompetitorInsights {
  topPerformingContent: Array<{ title: string; engagement: string; whyItWorks: string }>;
  postingFrequency: string;
  commonHooks: string[];
  contentGaps: string[];
  recommendedStrategy: string;
  summary: string;
}

async function analyzeCompetitor(platform: string, profileUrl: string): Promise<CompetitorInsights> {
  const prompt = `As a social media strategist, analyze a competitor's content strategy based on the following profile:

Platform: ${platform}
Profile URL: ${profileUrl}

Based on common patterns for successful ${platform} creators, generate a comprehensive competitor analysis.

Return ONLY valid JSON with this exact structure (no markdown):
{
  "topPerformingContent": [
    {"title": "content piece 1", "engagement": "high - 500K+ views", "whyItWorks": "explanation"},
    {"title": "content piece 2", "engagement": "medium - 100K views", "whyItWorks": "explanation"},
    {"title": "content piece 3", "engagement": "high - 1M+ views", "whyItWorks": "explanation"}
  ],
  "postingFrequency": "3-4 times per week, mostly on Tuesday and Thursday evenings",
  "commonHooks": ["hook pattern 1", "hook pattern 2", "hook pattern 3", "hook pattern 4", "hook pattern 5"],
  "contentGaps": ["gap 1", "gap 2", "gap 3"],
  "recommendedStrategy": "Detailed strategy recommendation paragraph",
  "summary": "Brief overall assessment"
}

Requirements:
- topPerformingContent: 3-5 content pieces with engagement analysis
- commonHooks: 5 hook patterns they commonly use
- contentGaps: 3-5 content gaps/opportunities
- recommendedStrategy: actionable strategy to outperform`;

  const completion = await requireOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  let data: CompetitorInsights;

  try {
    data = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Failed to parse competitor analysis");
    data = JSON.parse(match[0]);
  }

  return data;
}

// POST /competitor/analyze — submit a competitor URL for analysis
router.post("/competitor/analyze", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { platform, profileUrl } = req.body as { platform: string; profileUrl: string };

  if (!platform || !profileUrl) {
    res.status(400).json({ error: "platform and profileUrl are required" });
    return;
  }

  const validPlatforms = ["youtube", "instagram", "tiktok"];
  if (!validPlatforms.includes(platform)) {
    res.status(400).json({ error: `Platform must be one of: ${validPlatforms.join(", ")}` });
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

  // Create the analysis record
  const [analysis] = await db
    .insert(competitorAnalysesTable)
    .values({
      userId: user.id,
      platform,
      profileUrl,
      status: "processing",
    })
    .returning();

  try {
    const insights = await analyzeCompetitor(platform, profileUrl);

    // Save the report
    const [report] = await db
      .insert(competitorReportsTable)
      .values({
        analysisId: analysis.id,
        topPerformingContent: JSON.stringify(insights.topPerformingContent),
        postingFrequency: insights.postingFrequency,
        commonHooks: JSON.stringify(insights.commonHooks),
        contentGaps: JSON.stringify(insights.contentGaps),
        recommendedStrategy: insights.recommendedStrategy,
        summary: insights.summary,
      })
      .returning();

    // Update analysis status
    await db
      .update(competitorAnalysesTable)
      .set({ status: "completed" })
      .where(eq(competitorAnalysesTable.id, analysis.id));

    res.json({ analysis: { ...analysis, status: "completed" }, report });
  } catch (err) {
    await db
      .update(competitorAnalysesTable)
      .set({ status: "failed" })
      .where(eq(competitorAnalysesTable.id, analysis.id));

    req.log.error({ err }, "Competitor analysis failed");
    res.status(500).json({ error: "Competitor analysis failed. Please try again." });
  }
});

// GET /competitor/analyses — list user's competitor analyses
router.get("/competitor/analyses", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const analyses = await db
    .select()
    .from(competitorAnalysesTable)
    .where(eq(competitorAnalysesTable.userId, user.id))
    .orderBy(desc(competitorAnalysesTable.createdAt));

  res.json(analyses);
});

// GET /competitor/analyses/:id — get full analysis with report
router.get("/competitor/analyses/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [analysis] = await db
    .select()
    .from(competitorAnalysesTable)
    .where(eq(competitorAnalysesTable.id, id));

  if (!analysis) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  const [report] = await db
    .select()
    .from(competitorReportsTable)
    .where(eq(competitorReportsTable.analysisId, id));

  res.json({ analysis, report });
});

export default router;
