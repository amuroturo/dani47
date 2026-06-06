import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, generationsTable } from "@workspace/db";
import {
  GetGenerationParams,
  UpdateGenerationParams,
  UpdateGenerationBody,
  DeleteGenerationParams,
  DuplicateGenerationParams,
  ListHistoryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/history", async (req, res): Promise<void> => {
  const parsed = ListHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { platform, style, limit } = parsed.data;

  let query = db
    .select()
    .from(generationsTable)
    .orderBy(desc(generationsTable.createdAt))
    .limit(limit ?? 50)
    .$dynamic();

  if (platform) {
    query = query.where(eq(generationsTable.platform, platform));
  }
  if (style) {
    query = query.where(eq(generationsTable.style, style));
  }

  const rows = await query;
  res.json(rows);
});

router.get("/history/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetGenerationParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select()
    .from(generationsTable)
    .where(eq(generationsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.json(row);
});

router.patch("/history/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateGenerationParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateGenerationBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [row] = await db
    .update(generationsTable)
    .set(body.data)
    .where(eq(generationsTable.id, params.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.json(row);
});

router.delete("/history/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteGenerationParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .delete(generationsTable)
    .where(eq(generationsTable.id, params.data.id))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/history/:id/duplicate", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DuplicateGenerationParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [original] = await db
    .select()
    .from(generationsTable)
    .where(eq(generationsTable.id, params.data.id));

  if (!original) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  const [copy] = await db
    .insert(generationsTable)
    .values({
      userId: original.userId,
      idea: original.idea,
      platform: original.platform,
      style: original.style,
      targetAudience: original.targetAudience,
      hook: original.hook,
      videoIdea: original.videoIdea,
      script: original.script,
      scenes: original.scenes,
      caption: original.caption,
      hashtags: original.hashtags,
      viralScore: original.viralScore,
    })
    .returning();

  res.status(201).json(copy);
});

router.get("/stats", async (req, res): Promise<void> => {
  const totalResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(generationsTable);

  const totalGenerations = totalResult[0]?.count ?? 0;

  const avgResult = await db
    .select({ avg: sql<number>`avg(viral_score)::numeric(5,2)` })
    .from(generationsTable);

  const avgViralScore = avgResult[0]?.avg ? Number(avgResult[0].avg) : null;

  const topResult = await db
    .select({ max: sql<number>`max(viral_score)::int` })
    .from(generationsTable);

  const topViralScore = topResult[0]?.max ?? null;

  const platformRows = await db
    .select({
      platform: generationsTable.platform,
      count: sql<number>`count(*)::int`,
    })
    .from(generationsTable)
    .groupBy(generationsTable.platform);

  const styleRows = await db
    .select({
      style: generationsTable.style,
      count: sql<number>`count(*)::int`,
    })
    .from(generationsTable)
    .groupBy(generationsTable.style);

  const recentRows = await db
    .select()
    .from(generationsTable)
    .orderBy(desc(generationsTable.createdAt))
    .limit(5);

  res.json({
    totalGenerations,
    avgViralScore,
    topViralScore,
    platformBreakdown: platformRows,
    styleBreakdown: styleRows,
    recentGenerations: recentRows,
  });
});

export default router;
