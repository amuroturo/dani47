import { Router, type IRouter } from "express";
import { and, eq, desc, sql, type SQL } from "drizzle-orm";
import { db, generationsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";
import {
  GetGenerationParams,
  UpdateGenerationParams,
  UpdateGenerationBody,
  DeleteGenerationParams,
  DuplicateGenerationParams,
  ListHistoryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/history", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = getUserId(req);
  const { platform, style, limit } = parsed.data;

  const filters: SQL[] = [eq(generationsTable.userId, userId)];
  if (platform) {
    filters.push(eq(generationsTable.platform, platform));
  }
  if (style) {
    filters.push(eq(generationsTable.style, style));
  }

  const rows = await db
    .select()
    .from(generationsTable)
    .where(and(...filters))
    .orderBy(desc(generationsTable.createdAt))
    .limit(limit ?? 50);

  res.json(rows);
});

router.get("/history/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetGenerationParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = getUserId(req);
  const [row] = await db
    .select()
    .from(generationsTable)
    .where(
      and(eq(generationsTable.id, params.data.id), eq(generationsTable.userId, userId)),
    );

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.json(row);
});

router.patch("/history/:id", requireAuth, async (req, res): Promise<void> => {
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

  const userId = getUserId(req);
  const [row] = await db
    .update(generationsTable)
    .set(body.data)
    .where(
      and(eq(generationsTable.id, params.data.id), eq(generationsTable.userId, userId)),
    )
    .returning();

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.json(row);
});

router.delete("/history/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteGenerationParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = getUserId(req);
  const [row] = await db
    .delete(generationsTable)
    .where(
      and(eq(generationsTable.id, params.data.id), eq(generationsTable.userId, userId)),
    )
    .returning();

  if (!row) {
    res.status(404).json({ error: "Generation not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/history/:id/duplicate", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DuplicateGenerationParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const userId = getUserId(req);
  const [original] = await db
    .select()
    .from(generationsTable)
    .where(
      and(eq(generationsTable.id, params.data.id), eq(generationsTable.userId, userId)),
    );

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

router.get("/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const ownerFilter = eq(generationsTable.userId, userId);

  const totalResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(generationsTable)
    .where(ownerFilter);

  const totalGenerations = totalResult[0]?.count ?? 0;

  const avgResult = await db
    .select({ avg: sql<number>`avg(viral_score)::numeric(5,2)` })
    .from(generationsTable)
    .where(ownerFilter);

  const avgViralScore = avgResult[0]?.avg ? Number(avgResult[0].avg) : null;

  const topResult = await db
    .select({ max: sql<number>`max(viral_score)::int` })
    .from(generationsTable)
    .where(ownerFilter);

  const topViralScore = topResult[0]?.max ?? null;

  const platformRows = await db
    .select({
      platform: generationsTable.platform,
      count: sql<number>`count(*)::int`,
    })
    .from(generationsTable)
    .where(ownerFilter)
    .groupBy(generationsTable.platform);

  const styleRows = await db
    .select({
      style: generationsTable.style,
      count: sql<number>`count(*)::int`,
    })
    .from(generationsTable)
    .where(ownerFilter)
    .groupBy(generationsTable.style);

  const recentRows = await db
    .select()
    .from(generationsTable)
    .where(ownerFilter)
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
