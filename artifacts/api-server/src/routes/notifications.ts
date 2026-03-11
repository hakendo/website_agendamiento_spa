import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function fmt(n: any) {
  return { ...n, createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : n.createdAt };
}

router.get("/", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(notificationsTable).orderBy(notificationsTable.createdAt);
    res.json(rows.reverse().map(fmt));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.get("/unread-count", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(notificationsTable).where(eq(notificationsTable.read, false));
    res.json({ count: rows.length });
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.patch("/:id/read", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(notificationsTable).set({ read: true }).where(eq(notificationsTable.id, id));
    res.json({ success: true, message: "Marcado como leído" });
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.patch("/read-all", requireAdmin, async (_req, res) => {
  try {
    await db.update(notificationsTable).set({ read: true }).where(eq(notificationsTable.read, false));
    res.json({ success: true, message: "Todas marcadas como leídas" });
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

export default router;
