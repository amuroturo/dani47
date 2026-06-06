import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import crypto from "crypto";
import {
  db,
  workspacesTable,
  workspaceMembersTable,
  workspaceInvitesTable,
  usersTable,
  WORKSPACE_ROLES,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /workspaces — list user's workspaces
router.get("/workspaces", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const memberships = await db
    .select({
      workspace: workspacesTable,
      role: workspaceMembersTable.role,
    })
    .from(workspaceMembersTable)
    .innerJoin(workspacesTable, eq(workspaceMembersTable.workspaceId, workspacesTable.id))
    .where(eq(workspaceMembersTable.userId, user.id));

  res.json(memberships);
});

// POST /workspaces — create a workspace
router.post("/workspaces", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { name } = req.body as { name: string };

  if (!name) {
    res.status(400).json({ error: "Name is required" });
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

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);

  const [workspace] = await db
    .insert(workspacesTable)
    .values({
      name,
      slug,
      ownerId: user.id,
    })
    .returning();

  // Add creator as owner
  await db.insert(workspaceMembersTable).values({
    workspaceId: workspace.id,
    userId: user.id,
    role: "owner",
  });

  res.status(201).json(workspace);
});

// GET /workspaces/:id/members — list workspace members
router.get("/workspaces/:id/members", requireAuth, async (req, res): Promise<void> => {
  const workspaceId = parseInt(String(req.params.id), 10);

  const members = await db
    .select({
      member: workspaceMembersTable,
      user: {
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        avatarUrl: usersTable.avatarUrl,
      },
    })
    .from(workspaceMembersTable)
    .innerJoin(usersTable, eq(workspaceMembersTable.userId, usersTable.id))
    .where(eq(workspaceMembersTable.workspaceId, workspaceId));

  res.json(members);
});

// POST /workspaces/:id/invite — invite user by email
router.post("/workspaces/:id/invite", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const workspaceId = parseInt(String(req.params.id), 10);
  const { email, role } = req.body as { email: string; role: string };

  if (!email) {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  if (role && !WORKSPACE_ROLES.includes(role as typeof WORKSPACE_ROLES[number])) {
    res.status(400).json({ error: `Invalid role. Must be one of: ${WORKSPACE_ROLES.join(", ")}` });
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

  // Verify user is owner or admin of the workspace
  const [membership] = await db
    .select()
    .from(workspaceMembersTable)
    .where(
      and(
        eq(workspaceMembersTable.workspaceId, workspaceId),
        eq(workspaceMembersTable.userId, user.id),
      ),
    );

  if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
    res.status(403).json({ error: "Only owners and admins can invite members" });
    return;
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const [invite] = await db
    .insert(workspaceInvitesTable)
    .values({
      workspaceId,
      email,
      role: role || "viewer",
      token,
      invitedBy: user.id,
      expiresAt,
    })
    .returning();

  res.status(201).json(invite);
});

// POST /workspaces/accept-invite — accept an invite
router.post("/workspaces/accept-invite", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { token } = req.body as { token: string };

  if (!token) {
    res.status(400).json({ error: "Token is required" });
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

  const [invite] = await db
    .select()
    .from(workspaceInvitesTable)
    .where(eq(workspaceInvitesTable.token, token));

  if (!invite) {
    res.status(404).json({ error: "Invite not found" });
    return;
  }

  if (invite.status !== "pending") {
    res.status(400).json({ error: "Invite already used" });
    return;
  }

  if (new Date() > invite.expiresAt) {
    res.status(400).json({ error: "Invite has expired" });
    return;
  }

  // Add member
  await db.insert(workspaceMembersTable).values({
    workspaceId: invite.workspaceId,
    userId: user.id,
    role: invite.role,
  });

  // Mark invite as accepted
  await db
    .update(workspaceInvitesTable)
    .set({ status: "accepted" })
    .where(eq(workspaceInvitesTable.id, invite.id));

  res.json({ message: "Invite accepted" });
});

// PATCH /workspaces/:id/members/:memberId — update member role
router.patch("/workspaces/:id/members/:memberId", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const workspaceId = parseInt(String(req.params.id), 10);
  const memberId = parseInt(String(req.params.memberId), 10);
  const { role } = req.body as { role: string };

  if (!role || !WORKSPACE_ROLES.includes(role as typeof WORKSPACE_ROLES[number])) {
    res.status(400).json({ error: `Invalid role. Must be one of: ${WORKSPACE_ROLES.join(", ")}` });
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

  const [callerMembership] = await db
    .select()
    .from(workspaceMembersTable)
    .where(
      and(
        eq(workspaceMembersTable.workspaceId, workspaceId),
        eq(workspaceMembersTable.userId, user.id),
      ),
    );

  if (!callerMembership || callerMembership.role !== "owner") {
    res.status(403).json({ error: "Only owners can change member roles" });
    return;
  }

  const [updated] = await db
    .update(workspaceMembersTable)
    .set({ role })
    .where(eq(workspaceMembersTable.id, memberId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.json(updated);
});

// DELETE /workspaces/:id/members/:memberId — remove member
router.delete("/workspaces/:id/members/:memberId", requireAuth, async (req, res): Promise<void> => {
  const memberId = parseInt(String(req.params.memberId), 10);

  const [deleted] = await db
    .delete(workspaceMembersTable)
    .where(eq(workspaceMembersTable.id, memberId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
