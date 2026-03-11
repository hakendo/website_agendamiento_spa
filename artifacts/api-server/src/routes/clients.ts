import { Router, type IRouter } from "express";
import { db, clientsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function fmt(c: any) {
  return { ...c, createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt };
}

router.get("/", async (_req, res) => {
  try {
    const rows = await db.select().from(clientsTable).orderBy(clientsTable.createdAt);
    res.json(rows.map(fmt));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { name, company, testimonial, rating, photoUrl } = req.body;
    const inserted = await db.insert(clientsTable).values({ name, company: company || null, testimonial, rating: rating || 5, photoUrl: photoUrl || null }).returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al crear" });
  }
});

router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, company, testimonial, rating, photoUrl } = req.body;
    const updated = await db.update(clientsTable).set({ name, company: company || null, testimonial, rating, photoUrl: photoUrl || null }).where(eq(clientsTable.id, id)).returning();
    if (!updated[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(fmt(updated[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(clientsTable).where(eq(clientsTable.id, id));
    res.json({ success: true, message: "Eliminado" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

export default router;
