import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function parseImages(val: string): string[] {
  try { return JSON.parse(val); } catch { return []; }
}

function fmt(p: any, commentCount = 0) {
  return {
    ...p,
    images: parseImages(p.images),
    commentCount,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt,
  };
}

router.get("/", async (_req, res) => {
  try {
    const posts = await db.select().from(postsTable).orderBy(postsTable.createdAt);
    const comments = await db.select().from(commentsTable);
    const countMap: Record<number, number> = {};
    for (const c of comments) {
      countMap[c.postId] = (countMap[c.postId] || 0) + 1;
    }
    res.json(posts.map(p => fmt(p, countMap[p.id] || 0)));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const { title, description, category, images } = req.body;
    const imgs = Array.isArray(images) ? images.slice(0, 5) : [];
    const inserted = await db.insert(postsTable).values({ title, description, category, images: JSON.stringify(imgs) }).returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al crear" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db.select().from(postsTable).where(eq(postsTable.id, id));
    if (!rows[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    const count = await db.select().from(commentsTable).where(eq(commentsTable.postId, id));
    res.json(fmt(rows[0], count.length));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title, description, category, images } = req.body;
    const imgs = Array.isArray(images) ? images.slice(0, 5) : [];
    const updated = await db.update(postsTable).set({ title, description, category, images: JSON.stringify(imgs) }).where(eq(postsTable.id, id)).returning();
    if (!updated[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(fmt(updated[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(commentsTable).where(eq(commentsTable.postId, id));
    await db.delete(postsTable).where(eq(postsTable.id, id));
    res.json({ success: true, message: "Eliminado" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

router.get("/:id/comments", async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const rows = await db.select().from(commentsTable).where(eq(commentsTable.postId, postId));
    res.json(rows.map(c => ({ ...c, createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt })));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.post("/:id/comments", async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { authorName, content } = req.body;
    if (!authorName || !content) { res.status(400).json({ error: "Campos requeridos" }); return; }
    const inserted = await db.insert(commentsTable).values({ postId, authorName, content }).returning();
    const c = inserted[0];
    res.status(201).json({ ...c, createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : c.createdAt });
  } catch (e) {
    res.status(500).json({ error: "Error al comentar" });
  }
});

export default router;
