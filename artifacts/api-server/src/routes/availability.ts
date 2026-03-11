import { Router, type IRouter } from "express";
import { db, availabilityRulesTable, availabilityOverridesTable, appointmentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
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

router.get("/rules", async (_req, res) => {
  try {
    const rules = await db.select().from(availabilityRulesTable).orderBy(availabilityRulesTable.dayOfWeek);
    res.json(rules);
  } catch (e) {
    res.status(500).json({ error: "Error al obtener reglas" });
  }
});

router.post("/rules", requireAdmin, async (req, res) => {
  try {
    const { dayOfWeek, startTime, endTime, slotDurationMinutes, active } = req.body;
    const inserted = await db.insert(availabilityRulesTable).values({
      dayOfWeek,
      startTime,
      endTime,
      slotDurationMinutes: slotDurationMinutes || 60,
      active: active !== false,
    }).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    res.status(500).json({ error: "Error al crear regla" });
  }
});

router.patch("/rules/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { dayOfWeek, startTime, endTime, slotDurationMinutes, active } = req.body;
    const updates: any = {};
    if (dayOfWeek !== undefined) updates.dayOfWeek = dayOfWeek;
    if (startTime !== undefined) updates.startTime = startTime;
    if (endTime !== undefined) updates.endTime = endTime;
    if (slotDurationMinutes !== undefined) updates.slotDurationMinutes = slotDurationMinutes;
    if (active !== undefined) updates.active = active;
    const updated = await db.update(availabilityRulesTable).set(updates).where(eq(availabilityRulesTable.id, id)).returning();
    if (!updated[0]) { res.status(404).json({ error: "No encontrado" }); return; }
    res.json(updated[0]);
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

router.delete("/rules/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(availabilityRulesTable).where(eq(availabilityRulesTable.id, id));
    res.json({ success: true, message: "Regla eliminada" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

router.get("/overrides", requireAdmin, async (_req, res) => {
  try {
    const overrides = await db.select().from(availabilityOverridesTable).orderBy(availabilityOverridesTable.date);
    res.json(overrides);
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.post("/overrides", requireAdmin, async (req, res) => {
  try {
    const { date, available, customStartTime, customEndTime, reason } = req.body;
    const existing = await db.select().from(availabilityOverridesTable).where(eq(availabilityOverridesTable.date, date));
    if (existing[0]) {
      const updated = await db.update(availabilityOverridesTable).set({ available, customStartTime: customStartTime || null, customEndTime: customEndTime || null, reason: reason || null }).where(eq(availabilityOverridesTable.date, date)).returning();
      res.status(201).json(updated[0]);
      return;
    }
    const inserted = await db.insert(availabilityOverridesTable).values({ date, available, customStartTime: customStartTime || null, customEndTime: customEndTime || null, reason: reason || null }).returning();
    res.status(201).json(inserted[0]);
  } catch (e) {
    res.status(500).json({ error: "Error al crear override" });
  }
});

router.delete("/overrides/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(availabilityOverridesTable).where(eq(availabilityOverridesTable.id, id));
    res.json({ success: true, message: "Override eliminado" });
  } catch (e) {
    res.status(500).json({ error: "Error al eliminar" });
  }
});

router.get("/slots", async (req, res) => {
  try {
    const date = req.query.date as string;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: "Fecha requerida (YYYY-MM-DD)" });
      return;
    }

    const [year, month, day] = date.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();

    const override = await db.select().from(availabilityOverridesTable).where(eq(availabilityOverridesTable.date, date));
    
    if (override[0] && !override[0].available) {
      res.json({ date, slots: [], available: false });
      return;
    }

    let startTime: string | null = null;
    let endTime: string | null = null;
    let slotDuration = 60;

    if (override[0] && override[0].available) {
      startTime = override[0].customStartTime || null;
      endTime = override[0].customEndTime || null;
    }

    if (!startTime || !endTime) {
      const rules = await db.select().from(availabilityRulesTable).where(
        and(eq(availabilityRulesTable.dayOfWeek, dayOfWeek), eq(availabilityRulesTable.active, true))
      );
      if (!rules[0]) {
        res.json({ date, slots: [], available: false });
        return;
      }
      startTime = rules[0].startTime;
      endTime = rules[0].endTime;
      slotDuration = rules[0].slotDurationMinutes;
    }

    const allSlots = generateSlots(startTime!, endTime!, slotDuration);

    const bookedAppointments = await db.select().from(appointmentsTable).where(eq(appointmentsTable.date, date));
    const bookedTimes = new Set(
      bookedAppointments
        .filter(a => !["cancelado", "rechazado"].includes(a.status.toLowerCase()))
        .map(a => a.time)
    );

    const availableSlots = allSlots.filter(slot => !bookedTimes.has(slot));

    res.json({ date, slots: availableSlots, available: availableSlots.length > 0 });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error al obtener slots" });
  }
});

export default router;
