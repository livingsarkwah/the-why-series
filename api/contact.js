import { escapeHtml, getResendConfig, sendResend } from '../lib/email.js';

function respond(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json(body);
}

function isAllowedOrigin(req) {
  const publicSiteUrl = process.env.PUBLIC_SITE_URL;
  const origin = req.headers.origin;
  if (!publicSiteUrl || !origin) return false;

  try {
    return new URL(origin).origin === new URL(publicSiteUrl).origin;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { error: 'Method not allowed.' });
  }

  if (!isAllowedOrigin(req)) {
    return respond(res, 403, { error: 'This request is not allowed.' });
  }

  const recipient = process.env.CONTACT_EMAIL;
  if (!recipient) {
    return respond(res, 503, { error: 'Contact email is not configured.' });
  }

  try {
    getResendConfig();
  } catch {
    return respond(res, 503, { error: 'Email delivery is not configured.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim().replace(/[\r\n]+/g, ' ') : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    !name ||
    name.length > 200 ||
    !emailPattern.test(email) ||
    email.length > 254 ||
    !subject ||
    subject.length > 200 ||
    message.length < 1 ||
    message.length > 3000
  ) {
    return respond(res, 400, { error: 'Check the name, email, subject, and message fields.' });
  }

  const text = `Name: ${name}\nEmail: ${email}\n\n${message}`;
  const html = `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Message:</strong></p><pre style="white-space:pre-wrap;font:inherit">${escapeHtml(message)}</pre>`;

  try {
    await sendResend('/emails', {
      from: process.env.RESEND_FROM,
      to: [recipient],
      reply_to: email,
      subject: `Contact: ${subject}`,
      text,
      html,
    });
    return respond(res, 200, { sent: true });
  } catch (error) {
    console.error('Contact email delivery failed:', error);
    return respond(res, 502, { error: 'The message could not be sent. Please try again later.' });
  }
}
