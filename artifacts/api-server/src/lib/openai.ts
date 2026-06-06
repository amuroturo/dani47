import OpenAI from "openai";

/**
 * OpenAI client — lazily initialized.
 * When OPENAI_API_KEY is not set the client is `null` and AI-powered
 * routes should return 503 instead of crashing the server at startup.
 */
export const openai: OpenAI | null = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

/** Guard that throws a user-friendly error when AI is unavailable. */
export function requireOpenAI(): OpenAI {
  if (!openai) {
    const err: Error & { status?: number } = new Error(
      "AI features are unavailable — OPENAI_API_KEY is not configured.",
    );
    err.status = 503;
    throw err;
  }
  return openai;
}

export const SYSTEM_PROMPT = `You are a world-class viral content strategist specializing in TikTok, Instagram Reels, and YouTube Shorts. You create highly engaging, emotionally compelling, retention-optimized content designed to maximize views, shares, and watch time. You always generate structured outputs with hooks, scripts, and scene breakdowns optimized for viral performance.`;
