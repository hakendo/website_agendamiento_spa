import { Router, type IRouter } from "express";
import { db, appointmentsTable, visitsTable, availabilityRulesTable, availabilityOverridesTable, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sendNewAppointmentNotification, sendAppointmentResponseToClient } from "../lib/mailer.js";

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

function generateSlots(startTime: string, endTime: string, durationMinutes: number): string[] {
  const slots: string[] = [];
  const [startH, startM] = startTime.split(":").map(Number);
  const [endH, endM] = endTime.split(":").map(Number);
  let current = startH * 60 + startM;
  const end = endH * 60 + endM;
  while (current + durationMinutes <= end) {
    const h = Math.floor(current / 60).toString().padStart(2, "0");
    const m = (current % 60).toString().padStart(2, "0");
    slots.push(`${h}:${m}`);
    current += durationMinutes;
  }
  return slots;
}

async function checkSlotAvailable(date: string, time: string): Promise<boolean> {
  const [year, month, day] = date.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dayOfWeek = dateObj.getDay();

  const override = await db.select().from(availabilityOverridesTable).where(eq(availabilityOverridesTable.date, date));
  if (override[0] && !override[0].available) return false;

  let startTime: string | null = null;
  let endTime: string | null = null;
  let slotDuration = 60;

  if (override[0] && override[0].available && override[0].customStartTime && override[0].customEndTime) {
    startTime = override[0].customStartTime;
    endTime = override[0].customEndTime;
  } else {
    const rules = await db.select().from(availabilityRulesTable).where(
      and(eq(availabilityRulesTable.dayOfWeek, dayOfWeek), eq(availabilityRulesTable.active, true))
    );
    if (!rules[0]) return false;
    startTime = rules[0].startTime;
    endTime = rules[0].endTime;
    slotDuration = rules[0].slotDurationMinutes;
  }

  const allSlots = generateSlots(startTime!, endTime!, slotDuration);
  if (!allSlots.includes(time)) return false;

  const booked = await db.select().from(appointmentsTable).where(
    and(eq(appointmentsTable.date, date), eq(appointmentsTable.time, time))
  );
  const activeBooked = booked.filter(a => !["cancelado", "rechazado"].includes(a.status.toLowerCase()));
  return activeBooked.length === 0;
}

router.get("/", requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(appointmentsTable).orderBy(appointmentsTable.createdAt);
    res.json(rows.reverse().map(formatAppointment));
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

    const isAvailable = await checkSlotAvailable(date, time);
    if (!isAvailable) {
      res.status(409).json({ error: "El horario seleccionado ya no está disponible. Por favor elige otro horario." });
      return;
    }

    const inserted = await db.insert(appointmentsTable).values({
      name, email, phone, address, service, date, time, notes: notes || null,
      status: "pendiente",
    }).returning();

    const appt = inserted[0];

    await db.insert(notificationsTable).values({
      type: "new_appointment",
      title: "Nueva solicitud de cita",
      message: `${name} solicitó una visita para el ${date} a las ${time} — Servicio: ${service}`,
      relatedId: appt.id,
      read: false,
    });

    sendNewAppointmentNotification({ name, email, phone, service, date, time, address, notes }).catch(console.error);

    res.status(201).json(formatAppointment(appt));
  } catch (e) {
    console.error(e);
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

router.post("/:id/respond", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { action, adminResponse, proposedDate, proposedTime } = req.body;
    if (!action) { res.status(400).json({ error: "Acción requerida" }); return; }

    const rows = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id));
    if (!rows[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    const current = rows[0];

    let newStatus = current.status;
    if (action === "confirm") newStatus = "confirmado";
    else if (action === "reject") newStatus = "rechazado";
    else if (action === "propose") newStatus = "reprogramado";

    if (action === "propose" && proposedDate && proposedTime) {
      const slotOk = await checkSlotAvailable(proposedDate, proposedTime);
      if (!slotOk) {
        res.status(409).json({ error: "El horario propuesto tampoco está disponible. Por favor elige otro." });
        return;
      }
    }

    const updates: any = {
      status: newStatus,
      adminResponse: adminResponse || null,
    };
    if (action === "propose") {
      updates.proposedDate = proposedDate || null;
      updates.proposedTime = proposedTime || null;
    }

    const updated = await db.update(appointmentsTable).set(updates).where(eq(appointmentsTable.id, id)).returning();

    sendAppointmentResponseToClient({
      name: current.name,
      email: current.email,
      date: current.date,
      time: current.time,
      status: newStatus,
      adminResponse: adminResponse || null,
      proposedDate: proposedDate || null,
      proposedTime: proposedTime || null,
    }).catch(console.error);

    res.json(formatAppointment(updated[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error al responder" });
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

    if (status?.toLowerCase() === "completado") {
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
