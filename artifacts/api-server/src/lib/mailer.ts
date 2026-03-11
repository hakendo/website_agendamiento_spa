import nodemailer from "nodemailer";
import { db, settingsTable } from "@workspace/db";

async function getMailer() {
  const rows = await db.select().from(settingsTable);
  const s = rows[0];
  if (!s || !s.smtpHost || !s.smtpUser || !s.smtpPass) return null;
  return {
    transporter: nodemailer.createTransport({
      host: s.smtpHost,
      port: s.smtpPort || 587,
      secure: (s.smtpPort || 587) === 465,
      auth: { user: s.smtpUser, pass: s.smtpPass },
    }),
    from: s.smtpFrom || s.smtpUser,
    notifyEmail: s.notifyEmail || s.email,
  };
}

export async function sendNewAppointmentNotification(appointment: {
  name: string;
  email: string;
  phone: string;
  service: string;
  date: string;
  time: string;
  address: string;
  notes?: string | null;
}) {
  try {
    const mailer = await getMailer();
    if (!mailer || !mailer.notifyEmail) return;
    await mailer.transporter.sendMail({
      from: mailer.from,
      to: mailer.notifyEmail,
      subject: `Nueva solicitud de cita - ${appointment.name}`,
      html: `
        <h2>Nueva solicitud de visita técnica</h2>
        <p><strong>Cliente:</strong> ${appointment.name}</p>
        <p><strong>Email:</strong> ${appointment.email}</p>
        <p><strong>Teléfono:</strong> ${appointment.phone}</p>
        <p><strong>Servicio:</strong> ${appointment.service}</p>
        <p><strong>Fecha solicitada:</strong> ${appointment.date} a las ${appointment.time}</p>
        <p><strong>Dirección:</strong> ${appointment.address}</p>
        ${appointment.notes ? `<p><strong>Notas:</strong> ${appointment.notes}</p>` : ""}
        <p><em>Ingresa al panel de administración para confirmar o proponer otra fecha.</em></p>
      `,
    });
  } catch (e) {
    console.error("Error enviando email de notificación:", e);
  }
}

export async function sendAppointmentResponseToClient(appointment: {
  name: string;
  email: string;
  date: string;
  time: string;
  status: string;
  adminResponse?: string | null;
  proposedDate?: string | null;
  proposedTime?: string | null;
}) {
  try {
    const mailer = await getMailer();
    if (!mailer) return;
    let subject = "";
    let body = "";
    if (appointment.status === "confirmado") {
      subject = "Tu cita ha sido confirmada - Elecdom";
      body = `
        <h2>¡Tu cita ha sido confirmada!</h2>
        <p>Estimado/a <strong>${appointment.name}</strong>,</p>
        <p>Tu solicitud de visita ha sido confirmada para el <strong>${appointment.date} a las ${appointment.time}</strong>.</p>
        ${appointment.adminResponse ? `<p><strong>Mensaje del equipo:</strong> ${appointment.adminResponse}</p>` : ""}
        <p>Gracias por elegir Elecdom.</p>
      `;
    } else if (appointment.status === "rechazado") {
      subject = "Actualización sobre tu solicitud de cita - Elecdom";
      body = `
        <h2>Actualización de tu solicitud</h2>
        <p>Estimado/a <strong>${appointment.name}</strong>,</p>
        <p>Lamentablemente no podemos atenderte en la fecha solicitada.</p>
        ${appointment.adminResponse ? `<p><strong>Mensaje del equipo:</strong> ${appointment.adminResponse}</p>` : ""}
        <p>Por favor contáctanos para reagendar.</p>
      `;
    } else if (appointment.status === "reprogramado") {
      subject = "Nueva fecha propuesta para tu cita - Elecdom";
      body = `
        <h2>Te proponemos una nueva fecha</h2>
        <p>Estimado/a <strong>${appointment.name}</strong>,</p>
        <p>No podemos atenderte el ${appointment.date} a las ${appointment.time}, pero te proponemos:</p>
        <p><strong>Nueva fecha:</strong> ${appointment.proposedDate} a las ${appointment.proposedTime}</p>
        ${appointment.adminResponse ? `<p><strong>Mensaje del equipo:</strong> ${appointment.adminResponse}</p>` : ""}
        <p>Por favor confirma o contáctanos si esta fecha no te conviene.</p>
      `;
    }
    if (!subject) return;
    await mailer.transporter.sendMail({
      from: mailer.from,
      to: appointment.email,
      subject,
      html: body,
    });
  } catch (e) {
    console.error("Error enviando respuesta al cliente:", e);
  }
}
