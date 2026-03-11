import { Router, type IRouter } from "express";
import { db, visitsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function parsePhotos(val: string | null | undefined): string[] | null {
  if (!val) return null;
  try { return JSON.parse(val); } catch { return null; }
}

function fmt(v: any) {
  return {
    ...v,
    photos: parsePhotos(v.photos),
    createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : v.createdAt,
  };
}

router.get("/", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(visitsTable).orderBy(visitsTable.createdAt);
    res.json(rows.map(fmt));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.get("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db.select().from(visitsTable).where(eq(visitsTable.id, id));
    if (!rows[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(fmt(rows[0]));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { technicianNotes, photos, amountPaid, status } = req.body;
    const updates: any = {};
    if (technicianNotes !== undefined) updates.technicianNotes = technicianNotes;
    if (photos !== undefined) updates.photos = JSON.stringify(photos);
    if (amountPaid !== undefined) updates.amountPaid = amountPaid;
    if (status !== undefined) updates.status = status;
    const updated = await db.update(visitsTable).set(updates).where(eq(visitsTable.id, id)).returning();
    if (!updated[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(fmt(updated[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

export default router;
