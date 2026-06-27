const nodemailer = require('nodemailer');

// Uses Gmail SMTP with an "App Password" (not your normal Gmail password).
// Setup instructions are in DEPLOYMENT.md.
function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.NOTIFY_EMAIL_USER,
      pass: process.env.NOTIFY_EMAIL_PASS,
    },
  });
}

async function sendInquiryNotification(inquiry) {
  // If email isn't configured, skip silently rather than crashing the request.
  if (!process.env.NOTIFY_EMAIL_USER || !process.env.NOTIFY_EMAIL_PASS) {
    console.warn('Email notifications not configured — skipping email send.');
    return;
  }

  const transporter = getTransporter();

  const html = `
    <h2>New inquiry on Property Kare website</h2>
    <p><strong>Name:</strong> ${escapeHtml(inquiry.name)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(inquiry.phone)}</p>
    <p><strong>Interested in:</strong> ${escapeHtml(inquiry.interest || 'Not specified')}</p>
    <p><strong>Message:</strong><br>${escapeHtml(inquiry.message || '(no message)')}</p>
    <hr>
    <p style="color:#888;font-size:12px;">Received ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })} (Karachi time)</p>
  `;

  await transporter.sendMail({
    from: `"Property Kare Website" <${process.env.NOTIFY_EMAIL_USER}>`,
    to: process.env.NOTIFY_EMAIL_TO || process.env.NOTIFY_EMAIL_USER,
    subject: `New Inquiry: ${inquiry.name} — ${inquiry.interest || 'General'}`,
    html,
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = { sendInquiryNotification };
