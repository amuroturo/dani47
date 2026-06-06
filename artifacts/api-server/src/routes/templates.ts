import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import {
  db,
  templateCategoriesTable,
  templatesTable,
  usersTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /templates/categories — list all template categories
router.get("/templates/categories", async (_req, res): Promise<void> => {
  const categories = await db
    .select()
    .from(templateCategoriesTable)
    .orderBy(templateCategoriesTable.sortOrder);
  res.json(categories);
});

// POST /templates/categories — create a template category
router.post("/templates/categories", requireAuth, async (req, res): Promise<void> => {
  const { name, description, icon } = req.body as { name: string; description?: string; icon?: string };

  if (!name) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const [category] = await db
    .insert(templateCategoriesTable)
    .values({ name, slug, description: description ?? null, icon: icon ?? null })
    .returning();

  res.status(201).json(category);
});

// GET /templates — list templates with optional filters
router.get("/templates", async (req, res): Promise<void> => {
  const { categoryId, platform } = req.query;

  let query = db
    .select()
    .from(templatesTable)
    .where(eq(templatesTable.isPublic, true))
    .orderBy(desc(templatesTable.usageCount))
    .limit(50)
    .$dynamic();

  if (categoryId) {
    query = query.where(eq(templatesTable.categoryId, parseInt(String(categoryId), 10)));
  }
  if (platform) {
    query = query.where(eq(templatesTable.platform, String(platform)));
  }

  const templates = await query;
  res.json(templates);
});

// GET /templates/:id — get single template
router.get("/templates/:id", async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [template] = await db
    .select()
    .from(templatesTable)
    .where(eq(templatesTable.id, id));

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.json(template);
});

// POST /templates — create a template
router.post("/templates", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { categoryId, name, description, platform, hook, structure, cta, hashtags } = req.body as {
    categoryId: number;
    name: string;
    description?: string;
    platform: string;
    hook: string;
    structure: string;
    cta: string;
    hashtags?: string[];
  };

  if (!categoryId || !name || !platform || !hook || !structure || !cta) {
    res.status(400).json({ error: "categoryId, name, platform, hook, structure, and cta are required" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  const [template] = await db
    .insert(templatesTable)
    .values({
      categoryId,
      createdBy: user?.id ?? null,
      name,
      description: description ?? null,
      platform,
      hook,
      structure,
      cta,
      hashtags: JSON.stringify(hashtags ?? []),
    })
    .returning();

  res.status(201).json(template);
});

// PATCH /templates/:id — update a template
router.patch("/templates/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  const updates = req.body as Record<string, unknown>;

  if (updates.hashtags && Array.isArray(updates.hashtags)) {
    updates.hashtags = JSON.stringify(updates.hashtags);
  }

  const [template] = await db
    .update(templatesTable)
    .set(updates)
    .where(eq(templatesTable.id, id))
    .returning();

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.json(template);
});

// DELETE /templates/:id — delete a template
router.delete("/templates/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [deleted] = await db
    .delete(templatesTable)
    .where(eq(templatesTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.sendStatus(204);
});

// POST /templates/:id/use — increment usage count
router.post("/templates/:id/use", async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [template] = await db
    .update(templatesTable)
    .set({ usageCount: sql`${templatesTable.usageCount} + 1` })
    .where(eq(templatesTable.id, id))
    .returning();

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  res.json(template);
});

export default router;
