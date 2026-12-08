// NEW function. Trigger (Event): databases.6b127e53003d74956144.collections.tickets.documents.*.create
// Emails admins + users whose label matches the ticket's department(s).
import { Client, Users, Query } from 'node-appwrite';
import nodemailer from 'nodemailer';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export default async ({ req, res, log, error }) => {
  const t = req.bodyJson || {};
  if (!t.roomNumber) return res.json({ ok: false });
  const client = new Client().setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(req.headers['x-appwrite-key'] || process.env.APPWRITE_API_KEY);
  const depts = String(t.departments || '').split(',').map(x => x.trim().toLowerCase());
  const to = (await new Users(client).list([Query.limit(100)])).users
    .filter(u => u.status !== false && u.email && (u.labels.includes('admin') || u.labels.includes('manager') || depts.some(d => u.labels.includes(d))))
    .map(u => u.email);
  if (!to.length) { log('No recipients'); return res.json({ ok: true }); }

  const when = new Date(t.reportedAt || Date.now()).toLocaleString('en-GB', { timeZone: 'Africa/Dar_es_Salaam', dateStyle: 'full', timeStyle: 'medium' }) + ' (EAT)';
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;border-top:6px solid #E8622A;padding:16px">
    <h2 style="color:#E8622A;margin:0 0 8px">New guest concern – Room ${esc(t.roomNumber)}</h2>
    <p><b>Ticket:</b> ${esc(t.ticketId)}<br><b>Guest phone:</b> ${esc(t.phoneNumber)}<br><b>Time:</b> ${when}<br><b>Department(s):</b> ${esc(t.departments)}</p>
    <p><b>Concerns:</b> ${esc(t.concerns)}</p><p style="white-space:pre-line"><b>Details:</b><br>${esc(t.notes)}</p>
    <p><a href="${process.env.PORTAL_URL}" style="background:#E8622A;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open portal &amp; respond</a></p></div>`;
  try {
    const port = +(process.env.SMTP_PORT || 465);
    await nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } })
      .sendMail({ from: `"Tiffany Diamond Guest Care" <${process.env.SMTP_USER}>`, to: to.join(','),
        subject: `[URGENT ROOM CONCERN] - Room ${t.roomNumber}`, html });
  } catch (e) { error('Email failed: ' + e.message); }
  return res.json({ ok: true });
};
