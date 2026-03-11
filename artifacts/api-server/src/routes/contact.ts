import { Router, type IRouter } from "express";
import { db, contactsTable } from "@workspace/db";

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

router.post("/", async (req, res) => {
  try {
    const { name, email, phone, message, honeypot } = req.body;
    if (honeypot) {
      res.json({ success: true, message: "Mensaje enviado" });
      return;
    }
    if (!name || !email || !message) {
      res.status(400).json({ error: "Campos requeridos" });
      return;
    }
    await db.insert(contactsTable).values({ name, email, phone: phone || null, message });
    res.status(201).json({ success: true, message: "Mensaje enviado exitosamente" });
  } catch (e) {
    res.status(500).json({ error: "Error al enviar" });
  }
});

router.get("/list", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(contactsTable).orderBy(contactsTable.createdAt);
    res.json(rows.map(fmt));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

export default router;
