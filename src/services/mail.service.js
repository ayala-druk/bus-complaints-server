const nodemailer = require('nodemailer');
const config = require('../config');
const { HttpError } = require('../utils/helpers');

let transporter = null;

/** ה-transporter נוצר פעם אחת, רק אם שליחת מיילים מופעלת */
function getTransporter() {
  if (!config.mail.enabled) return null;
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure, // true עבור פורט 465
    auth: { user: config.mail.user, pass: config.mail.pass },
  });
  return transporter;
}

/**
 * שליחת מייל.
 * כשה-MAIL_ENABLED=false המייל רק מודפס לקונסול - כך אפשר לפתח ולבדוק
 * את כל הזרימה בלי חשבון SMTP אמיתי.
 */
async function sendMail({ to, subject, text, html }) {
  if (!to) throw new HttpError(400, 'חסרה כתובת נמען (to)');
  if (!subject) throw new HttpError(400, 'חסרה כותרת (subject)');
  if (!text && !html) throw new HttpError(400, 'חסר תוכן ההודעה (text או html)');

  const tx = getTransporter();

  if (!tx) {
    console.log('\n📧 [MAIL:DRY-RUN] שליחת מייל מדומה (MAIL_ENABLED=false)');
    console.log(`   אל: ${to}`);
    console.log(`   נושא: ${subject}`);
    console.log(`   תוכן: ${(text || html).slice(0, 300)}\n`);
    return { sent: false, dryRun: true, to, subject };
  }

  const info = await tx.sendMail({ from: config.mail.from, to, subject, text, html });
  return { sent: true, dryRun: false, to, subject, messageId: info.messageId };
}

/** תבנית HTML לתגובת עובד החברה על תלונה */
function buildComplaintReplyEmail(complaint) {
  const subject = `תלונה מספר ${complaint.id} - התקבלה תגובה`;

  const text =
    `שלום,\n\n` +
    `התלונה שהגשת בנוגע לקו ${complaint.busNumber} מתאריך ${complaint.date} טופלה.\n\n` +
    `תוכן התלונה: ${complaint.desc}\n\n` +
    `תגובת נציג החברה: ${complaint.empDesc}\n\n` +
    `תודה על הפנייה,\nמערכת תלונות התחבורה הציבורית`;

  const html = `
  <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;background:#f4f6f8;padding:24px">
    <div style="max-width:600px;margin:auto;background:#fff;border-radius:10px;overflow:hidden;
                box-shadow:0 2px 8px rgba(0,0,0,.08)">
      <div style="background:#0d47a1;color:#fff;padding:18px 24px">
        <h2 style="margin:0;font-size:20px">התלונה שלך טופלה</h2>
      </div>
      <div style="padding:24px;color:#222;line-height:1.7">
        <p>שלום,</p>
        <p>
          התלונה שהגשת בנוגע לקו <b>${complaint.busNumber}</b>
          (${complaint.busFrom} ← ${complaint.busTo})
          מתאריך <b>${complaint.date}</b> בשעה <b>${complaint.time}</b> טופלה.
        </p>
        <table style="width:100%;border-collapse:collapse;margin:18px 0">
          <tr>
            <td style="padding:10px;background:#eef2f7;width:130px;vertical-align:top">מספר תלונה</td>
            <td style="padding:10px;background:#f9fafb">${complaint.id}</td>
          </tr>
          <tr>
            <td style="padding:10px;background:#eef2f7;vertical-align:top">תוכן התלונה</td>
            <td style="padding:10px;background:#f9fafb">${complaint.desc}</td>
          </tr>
          <tr>
            <td style="padding:10px;background:#eef2f7;vertical-align:top">תגובת הנציג</td>
            <td style="padding:10px;background:#f9fafb"><b>${complaint.empDesc}</b></td>
          </tr>
        </table>
        <p style="color:#555;font-size:13px">
          מייל זה נשלח אוטומטית ממערכת תלונות התחבורה הציבורית. אין להשיב לכתובת זו.
        </p>
      </div>
    </div>
  </div>`;

  return { subject, text, html };
}

module.exports = { sendMail, buildComplaintReplyEmail };
