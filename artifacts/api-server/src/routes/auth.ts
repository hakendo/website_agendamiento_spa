import { Router, type IRouter } from "express";
import { db, adminsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "Username y contraseña requeridos" });
      return;
    }
    const admins = await db.select().from(adminsTable).where(eq(adminsTable.username, username));
    const admin = admins[0];
    if (!admin || admin.password !== password) {
      res.status(401).json({ error: "Credenciales incorrectas" });
      return;
    }
    (req.session as any).adminId = admin.id;
    (req.session as any).adminUsername = admin.username;
    res.json({ success: true, user: { id: admin.id, username: admin.username } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error interno" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: "Sesión cerrada" });
  });
});

router.get("/me", async (req, res) => {
  const adminId = (req.session as any)?.adminId;
  if (!adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  try {
    const admins = await db.select().from(adminsTable).where(eq(adminsTable.id, adminId));
    const admin = admins[0];
    if (!admin) {
      res.status(401).json({ error: "Admin no encontrado" });
      return;
    }
    res.json({ id: admin.id, username: admin.username });
  } catch (e) {
    res.status(500).json({ error: "Error interno" });
  }
});

export default router;
