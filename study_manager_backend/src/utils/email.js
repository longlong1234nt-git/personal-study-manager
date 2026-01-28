// src/utils/email.js
let sgMail = null;
try { sgMail = require('@sendgrid/mail'); } catch {}

const FROM = process.env.EMAIL_FROM || 'no-reply@example.com';
const KEY  = process.env.SENDGRID_API_KEY || '';
const DEV_MOCK = process.env.EMAIL_DEV_MOCK === '1' || !KEY || !sgMail;

async function sendEmail({ to, subject, html }) {
  if (DEV_MOCK) {
    console.warn('[email][DEV MOCK] would send:', { to, from: FROM, subject });
    console.warn(html);
    return { mocked: true };
  }
  sgMail.setApiKey(KEY);
  return sgMail.send({ to, from: FROM, subject, html });
}

module.exports = { sendEmail };
