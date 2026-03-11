import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";

const router: IRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  if (!(req.session as any)?.adminId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }
  next();
}

function fmt(s: any) {
  return { ...s, updatedAt: s.updatedAt instanceof Date ? s.updatedAt.toISOString() : s.updatedAt };
}

async function ensureSettings() {
  const rows = await db.select().from(settingsTable);
  if (rows.length === 0) {
    const inserted = await db.insert(settingsTable).values({}).returning();
    return inserted[0];
  }
  return rows[0];
}

router.get("/", async (_req, res) => {
  try {
    const s = await ensureSettings();
    res.json(fmt(s));
  } catch (e) {
    res.status(500).json({ error: "Error" });
  }
});

router.patch("/", requireAdmin, async (req, res) => {
  try {
    const s = await ensureSettings();
    const { siteName, seoTitle, seoDescription, seoKeywords, logoUrl, primaryFont, responseTime, phone, email, address, socialFacebook, socialInstagram } = req.body;
    const updates: any = { updatedAt: new Date() };
    if (siteName !== undefined) updates.siteName = siteName;
    if (seoTitle !== undefined) updates.seoTitle = seoTitle;
    if (seoDescription !== undefined) updates.seoDescription = seoDescription;
    if (seoKeywords !== undefined) updates.seoKeywords = seoKeywords;
    if (logoUrl !== undefined) updates.logoUrl = logoUrl;
    if (primaryFont !== undefined) updates.primaryFont = primaryFont;
    if (responseTime !== undefined) updates.responseTime = responseTime;
    if (phone !== undefined) updates.phone = phone;
    if (email !== undefined) updates.email = email;
    if (address !== undefined) updates.address = address;
    if (socialFacebook !== undefined) updates.socialFacebook = socialFacebook;
    if (socialInstagram !== undefined) updates.socialInstagram = socialInstagram;
    const { eq } = await import("drizzle-orm");
    const updated = await db.update(settingsTable).set(updates).where(eq(settingsTable.id, s.id)).returning();
    res.json(fmt(updated[0]));
  } catch (e) {
    res.status(500).json({ error: "Error al actualizar" });
  }
});

export default router;
