import { Router, type IRouter } from "express";
import { db, appointmentsTable, visitsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function parseVisitPhotos(val: string | null | undefined): string[] | null {
  if (!val) return null;
  try { return JSON.parse(val); } catch { return null; }
}

function formatAppointment(a: any) {
  return {
    ...a,
    visitPhotos: parseVisitPhotos(a.visitPhotos),
    createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : a.createdAt,
  };
}

router.get("/", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(appointmentsTable).orderBy(appointmentsTable.createdAt);
    res.json(rows.map(formatAppointment));
  } catch (e) {
    res.status(500).json({ error: "Error al obtener citas" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, email, phone, address, service, date, time, notes } = req.body;
    if (!name || !email || !phone || !address || !service || !date || !time) {
      res.status(400).json({ error: "Todos los campos son requeridos" });
      return;
    }
    const inserted = await db.insert(appointmentsTable).values({
      name, email, phone, address, service, date, time, notes: notes || null,
      status: "pendiente",
    }).returning();
    res.status(201).json(formatAppointment(inserted[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al crear cita" });
  }
});

router.get("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
    if (!rows[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(formatAppointment(rows[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al obtener cita" });
  }
});

router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, visitNotes, visitPhotos, amountPaid, notes } = req.body;
    const updates: any = {};
    if (status !== undefined) updates.status = status;
    if (visitNotes !== undefined) updates.visitNotes = visitNotes;
    if (visitPhotos !== undefined) updates.visitPhotos = JSON.stringify(visitPhotos);
    if (amountPaid !== undefined) updates.amountPaid = amountPaid;
    if (notes !== undefined) updates.notes = notes;
    const updated = await db.update(appointmentsTable).set(updates).where(eq(appointmentsTable.id, id)).returning();
    if (!updated[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    
    if (status === "completado") {
      const existing = await db.select().from(visitsTable).where(eq(visitsTable.appointmentId, id));
      if (!existing[0]) {
        const appt = updated[0];
        await db.insert(visitsTable).values({
          appointmentId: id,
          clientName: appt.name,
          address: appt.address,
          visitDate: appt.date,
          visitTime: appt.time,
          technicianNotes: visitNotes || appt.visitNotes || null,
          photos: visitPhotos ? JSON.stringify(visitPhotos) : appt.visitPhotos,
          amountPaid: amountPaid || appt.amountPaid || null,
          status: "completado",
        });
      }
    }
    
    res.json(formatAppointment(updated[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar cita" });
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id));
    res.json({ success: true, message: "Cita eliminada" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

export default router;
