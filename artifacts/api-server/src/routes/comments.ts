import { Router, type IRouter } from "express";
import { db, commentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(commentsTable).where(eq(commentsTable.id, id));
    res.json({ success: true, message: "Comentario eliminado" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

export default router;
