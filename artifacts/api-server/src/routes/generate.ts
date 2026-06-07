import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, generationsTable } from "@workspace/db";
import { GenerateContentBody, AnalyzeContentBody } from "@workspace/api-zod";
import { requireOpenAI, SYSTEM_PROMPT } from "../lib/openai";

const router: IRouter = Router();

router.post("/generate", async (req, res): Promise<void> => {
  const parsed = GenerateContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { idea, platform, style, targetAudience, userId } = parsed.data;
  // Prefer the authenticated Clerk user so generations are scoped per-user.
  const ownerId = getAuth(req)?.userId ?? userId ?? null;

  const platformLabel =
    platform === "tiktok"
      ? "TikTok"
      : platform === "instagram"
        ? "Instagram Reels"
        : "YouTube Shorts";

  const prompt = `Generate viral ${platformLabel} content for the following idea:

Idea: ${idea}
Platform: ${platformLabel}
Style: ${style}
${targetAudience ? `Target Audience: ${targetAudience}` : ""}

Return ONLY valid JSON with this exact structure (no markdown, no code blocks):
{
  "hook": "extremely attention-grabbing first 1-3 seconds",
  "videoIdea": "clear concept based on the input",
  "script": "full narration script max 90 seconds, natural speaking tone, short sentences",
  "scenes": [
    {
      "sceneNumber": 1,
      "visualDescription": "what the viewer sees",
      "cameraStyle": "camera technique",
      "stockKeywords": ["keyword1", "keyword2", "keyword3"]
    }
  ],
  "caption": "engagement-optimized caption",
  "hashtags": ["hashtag1", "hashtag2"],
  "viralScore": 85
}

Requirements:
- scenes: 5-8 scenes
- hashtags: 10-25 relevant hashtags (without # prefix)
- viralScore: 1-100 based on hook strength, clarity, trend potential
- script: max 90 seconds when spoken aloud (~200 words)
- All content optimized for ${platformLabel} algorithm`;

  try {
    const completion = await requireOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 2000,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    let data: {
      hook: string;
      videoIdea: string;
      script: string;
      scenes: Array<{
        sceneNumber: number;
        visualDescription: string;
        cameraStyle: string;
        stockKeywords: string[];
      }>;
      caption: string;
      hashtags: string[];
      viralScore: number;
    };

    try {
      data = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) {
        res.status(500).json({ error: "Failed to parse AI response" });
        return;
      }
      data = JSON.parse(match[0]);
    }

    const [saved] = await db
      .insert(generationsTable)
      .values({
        userId: ownerId,
        idea,
        platform,
        style,
        targetAudience: targetAudience ?? null,
        hook: data.hook,
        videoIdea: data.videoIdea,
        script: data.script,
        scenes: JSON.stringify(data.scenes),
        caption: data.caption,
        hashtags: JSON.stringify(data.hashtags),
        viralScore: data.viralScore,
      })
      .returning();

    res.json({
      id: saved.id,
      hook: data.hook,
      videoIdea: data.videoIdea,
      script: data.script,
      scenes: data.scenes,
      caption: data.caption,
      hashtags: data.hashtags,
      viralScore: data.viralScore,
      platform,
      style,
      idea,
    });
  } catch (err) {
    req.log.error({ err }, "Content generation failed");
    res.status(500).json({ error: "AI generation failed. Please try again." });
  }
});

router.post("/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { description, platform, currentCaption, currentHook } = parsed.data;

  const prompt = `Analyze this content and provide specific improvement suggestions:

Description: ${description}
${platform ? `Platform: ${platform}` : ""}
${currentHook ? `Current Hook: ${currentHook}` : ""}
${currentCaption ? `Current Caption: ${currentCaption}` : ""}

Return ONLY valid JSON with this exact structure (no markdown):
{
  "betterHook": "improved hook that is more attention-grabbing",
  "betterCaption": "improved caption optimized for engagement",
  "editingIdeas": ["editing suggestion 1", "editing suggestion 2", "editing suggestion 3"],
  "trendingImprovements": ["trending improvement 1", "trending improvement 2", "trending improvement 3"],
  "overallScore": 72
}

Requirements:
- editingIdeas: 3-5 specific editing suggestions
- trendingImprovements: 3-5 ways to align with current trends
- overallScore: 1-100 current content quality score`;

  try {
    const completion = await requireOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 1000,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    let data: {
      betterHook: string;
      betterCaption: string;
      editingIdeas: string[];
      trendingImprovements: string[];
      overallScore: number;
    };

    try {
      data = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) {
        res.status(500).json({ error: "Failed to parse AI response" });
        return;
      }
      data = JSON.parse(match[0]);
    }

    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Content analysis failed");
    res.status(500).json({ error: "AI analysis failed. Please try again." });
  }
});

export default router;
