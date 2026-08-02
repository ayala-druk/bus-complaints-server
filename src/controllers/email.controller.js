const mailService = require('../services/mail.service');
const { asyncHandler, requireFields } = require('../utils/helpers');

// POST /sendEmail        { to, subject, text }
const sendEmail = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['to', 'subject', 'text']);
  const result = await mailService.sendMail({
    to: body.to,
    subject: body.subject,
    text: body.text,
  });
  res.json({ message: result.dryRun ? 'מייל מדומה (MAIL_ENABLED=false)' : 'המייל נשלח', ...result });
});

// POST /sendHTMLEmail    { to, subject, html }
const sendHTMLEmail = asyncHandler(async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['to', 'subject', 'html']);
  const result = await mailService.sendMail({
    to: body.to,
    subject: body.subject,
    html: body.html,
    text: body.text, // גרסת טקסט אופציונלית ללקוחות שלא מציגים HTML
  });
  res.json({ message: result.dryRun ? 'מייל מדומה (MAIL_ENABLED=false)' : 'המייל נשלח', ...result });
});

module.exports = { sendEmail, sendHTMLEmail };
