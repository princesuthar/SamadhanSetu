const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const { EMAIL_USER, EMAIL_PASS, EMAIL_HOST, EMAIL_PORT } = process.env;
  if (!EMAIL_USER || !EMAIL_PASS) {
    return null;
  }

  transporter = EMAIL_HOST
    ? nodemailer.createTransport({
        host: EMAIL_HOST,
        port: Number(EMAIL_PORT) || 587,
        secure: Number(EMAIL_PORT) === 465,
        auth: { user: EMAIL_USER, pass: EMAIL_PASS }
      })
    : nodemailer.createTransport({
        service: 'gmail',
        auth: { user: EMAIL_USER, pass: EMAIL_PASS }
      });

  return transporter;
}

/**
 * Send an optional notification email via Nodemailer.
 * Silently skips if EMAIL_USER / EMAIL_PASS are not configured.
 */
const sendEmail = async ({ to, subject, text, html }) => {
  if (!to || !subject) {
    return { sent: false, skipped: true };
  }

  const mailer = getTransporter();
  if (!mailer) {
    return { sent: false, skipped: true };
  }

  try {
    const info = await mailer.sendMail({
      from: `"SamadhanSetu" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email delivery failed:', error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = sendEmail;
