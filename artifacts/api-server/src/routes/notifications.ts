import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import {
  db,
  notificationsTable,
  usersTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /notifications — get user's notifications
router.get("/notifications", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const limit = Math.min(parseInt(String(req.query.limit ?? "20"), 10), 50);

  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, user.id))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(limit);

  const unreadCount = notifications.filter((n) => !n.read).length;

  res.json({ notifications, unreadCount });
});

// PATCH /notifications/:id/read — mark notification as read
router.patch("/notifications/:id/read", requireAuth, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);

  const [notification] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.id, id))
    .returning();

  if (!notification) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  res.json(notification);
});

// POST /notifications/read-all — mark all notifications as read
router.post("/notifications/read-all", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(
      and(
        eq(notificationsTable.userId, user.id),
        eq(notificationsTable.read, false),
      ),
    );

  res.json({ message: "All notifications marked as read" });
});

export default router;
