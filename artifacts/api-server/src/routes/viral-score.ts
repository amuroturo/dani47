import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  db,
  viralScoresTable,
  generationsTable,
  VIRAL_SCORE_WEIGHTS,
} from "@workspace/db";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

interface ScoreBreakdown {
  hookStrength: number;
  retentionProbability: number;
  shareability: number;
  trendAlignment: number;
  hookAnalysis: string;
  retentionAnalysis: string;
  shareabilityAnalysis: string;
  trendAnalysis: string;
  recommendations: string[];
}

async function computeViralScore(content: {
  hook: string;
  script: string;
  caption: string;
  platform: string;
  hashtags: string;
}): Promise<ScoreBreakdown> {
  const prompt = `Analyze the following content for viral potential and provide detailed scores.

Hook: ${content.hook}
Script: ${content.script}
Caption: ${content.caption}
Platform: ${content.platform}
Hashtags: ${content.hashtags}

Return ONLY valid JSON with this exact structure (no markdown):
{
  "hookStrength": 85,
  "retentionProbability": 78,
  "shareability": 72,
  "trendAlignment": 65,
  "hookAnalysis": "Analysis of why the hook works or doesn't",
  "retentionAnalysis": "Analysis of content retention potential",
  "shareabilityAnalysis": "Analysis of shareability factors",
  "trendAnalysis": "Analysis of trend alignment",
  "recommendations": ["specific improvement 1", "specific improvement 2", "specific improvement 3"]
}

Score each component 0-100. Be specific and actionable in your analysis.`;

  const completion = await requireOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  let data: ScoreBreakdown;

  try {
    data = JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("Failed to parse viral score response");
    }
    data = JSON.parse(match[0]);
  }

  return data;
}

function calculateOverallScore(breakdown: ScoreBreakdown): number {
  return Math.round(
    breakdown.hookStrength * VIRAL_SCORE_WEIGHTS.hookStrength +
    breakdown.retentionProbability * VIRAL_SCORE_WEIGHTS.retentionProbability +
    breakdown.shareability * VIRAL_SCORE_WEIGHTS.shareability +
    breakdown.trendAlignment * VIRAL_SCORE_WEIGHTS.trendAlignment,
  );
}

// POST /viral-score/:generationId — compute viral score for a generation
router.post("/viral-score/:generationId", async (req, res): Promise<void> => {
  const generationId = parseInt(String(req.params.generationId), 10);

  const [generation] = await db
    .select()
    .from(generationsTable)
    .where(eq(generationsTable.id, generationId));

  if (!generation) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  try {
    const breakdown = await computeViralScore({
      hook: generation.hook,
      script: generation.script,
      caption: generation.caption,
      platform: generation.platform,
      hashtags: generation.hashtags,
    });

    const overallScore = calculateOverallScore(breakdown);

    const [score] = await db
      .insert(viralScoresTable)
      .values({
        generationId,
        overallScore,
        hookStrength: breakdown.hookStrength,
        retentionProbability: breakdown.retentionProbability,
        shareability: breakdown.shareability,
        trendAlignment: breakdown.trendAlignment,
        hookAnalysis: breakdown.hookAnalysis,
        retentionAnalysis: breakdown.retentionAnalysis,
        shareabilityAnalysis: breakdown.shareabilityAnalysis,
        trendAnalysis: breakdown.trendAnalysis,
        recommendations: JSON.stringify(breakdown.recommendations),
      })
      .returning();

    // Update generation's viral score
    await db
      .update(generationsTable)
      .set({ viralScore: overallScore })
      .where(eq(generationsTable.id, generationId));

    res.json({
      ...score,
      weights: VIRAL_SCORE_WEIGHTS,
    });
  } catch (err) {
    req.log.error({ err }, "Viral score computation failed");
    res.status(500).json({ error: "Failed to compute viral score" });
  }
});

// GET /viral-score/:generationId — get existing score for a generation
router.get("/viral-score/:generationId", async (req, res): Promise<void> => {
  const generationId = parseInt(String(req.params.generationId), 10);

  const [score] = await db
    .select()
    .from(viralScoresTable)
    .where(eq(viralScoresTable.generationId, generationId));

  if (!score) {
    res.status(404).json({ error: "Viral score not found" });
    return;
  }

  res.json({
    ...score,
    weights: VIRAL_SCORE_WEIGHTS,
  });
});

export default router;
