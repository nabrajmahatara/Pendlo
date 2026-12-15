import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: { user, pass },
    });
  }
  return transporter;
}

export function isGmailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

export async function sendGmailNotification({ to, subject, title, message, actionUrl, badgeText = 'Pendlo Reminder' }) {
  const mailer = getTransporter();
  if (!mailer) {
    return { sent: false, reason: 'gmail_not_configured' };
  }

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const link = actionUrl || clientUrl;

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#F7F5F2; padding:32px 16px; color:#1C1917;">
      <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border:1px solid #E7E5E4; border-radius:14px; overflow:hidden;">
        <div style="padding:20px 24px; border-bottom:1px solid #F0ECE6; display:flex; align-items:center; justify-content:space-between;">
          <span style="font-weight:700; font-size:18px; letter-spacing:-0.02em; color:#0F766E;">Pendlo</span>
          <span style="font-size:12px; font-weight:600; background:#F0FDFA; color:#0F766E; padding:4px 10px; border-radius:999px;">${badgeText}</span>
        </div>
        <div style="padding:24px;">
          <h2 style="margin:0 0 10px; font-size:18px; color:#1C1917;">${title}</h2>
          <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#57534E;">${message}</p>
          <a href="${link}" style="display:inline-block; background:#0F766E; color:#FFFFFF; text-decoration:none; font-weight:600; font-size:14px; padding:10px 18px; border-radius:8px;">Open in Pendlo</a>
        </div>
        <div style="padding:14px 24px; background:#FAF8F5; border-top:1px solid #F0ECE6; font-size:12px; color:#78716C;">
          You received this because Gmail notifications are enabled in your Pendlo preferences.
        </div>
      </div>
    </div>
  `;

  try {
    const info = await mailer.sendMail({
      from: `"Pendlo" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      html,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error('Gmail send error:', err.message);
    return { sent: false, reason: err.message };
  }
}
