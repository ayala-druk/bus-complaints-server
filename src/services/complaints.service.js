const pool = require('../db');
const complaintsRepo = require('../repositories/complaints.repo');
const usersRepo = require('../repositories/users.repo');
const mailService = require('./mail.service');
const {
  HttpError,
  isDate,
  isTime,
  isNonEmptyString,
  resolveDateRange,
  toId,
} = require('../utils/helpers');

/** תלונות פתוחות; ללא query - השבוע האחרון (ברירת מחדל לפי האיפיון) */
async function getOpenComplaints({ from, to }) {
  const range = resolveDateRange(from, to);
  const complaints = await complaintsRepo.findOpen(range);
  return { range, complaints };
}

async function getByUserId(userId, onlyCompleted) {
  const user = await usersRepo.findById(userId);
  if (!user) throw new HttpError(404, `לא נמצא משתמש עם קוד ${userId}`);
  return complaintsRepo.findByUserId(userId, onlyCompleted);
}

async function getByEmpId(empId) {
  const emp = await usersRepo.findById(empId);
  if (!emp) throw new HttpError(404, `לא נמצא עובד עם קוד ${empId}`);
  if (emp.role !== 2) throw new HttpError(400, `המשתמש ${empId} אינו עובד חברה (role=2)`);
  return complaintsRepo.findByEmpId(empId);
}

async function getById(id) {
  const complaint = await complaintsRepo.findById(id);
  if (!complaint) throw new HttpError(404, `לא נמצאה תלונה עם קוד ${id}`);
  return complaint;
}

/** הכנסת תלונה חדשה ע"י משתמש */
async function addComplaint(body) {
  const busId = toId(body.busId, 'busId');
  const userId = toId(body.userId, 'userId');

  if (!isNonEmptyString(body.desc)) throw new HttpError(400, 'חסר תיאור התלונה (desc)');
  if (!isDate(body.date)) throw new HttpError(400, 'date חייב להיות בפורמט YYYY-MM-DD');
  if (!isTime(body.time)) throw new HttpError(400, 'time חייב להיות בפורמט HH:MM או HH:MM:SS');

  const [[bus]] = await pool.query('SELECT id FROM bus WHERE id = ?', [busId]);
  if (!bus) throw new HttpError(404, `לא נמצא קו אוטובוס עם קוד ${busId}`);

  const user = await usersRepo.findById(userId);
  if (!user) throw new HttpError(404, `לא נמצא משתמש עם קוד ${userId}`);

  let stopNumber = null;
  if (body.stopNumber !== undefined && body.stopNumber !== null && body.stopNumber !== '') {
    stopNumber = toId(body.stopNumber, 'stopNumber');
  }

  return complaintsRepo.create({
    busId,
    stopNumber,
    date: body.date,
    time: body.time,
    desc: String(body.desc).trim(),
    userId,
  });
}

/**
 * עדכון תלונה: שיוך לעובד / כתיבת תגובה / סגירה.
 * לפי האיפיון: כשעובד כותב תגובה - empDesc מתעדכן ו-completed הופך ל-true,
 * והמשתמש מקבל מייל מיידי עם התגובה.
 */
async function updateComplaint(id, body) {
  const existing = await complaintsRepo.findById(id);
  if (!existing) throw new HttpError(404, `לא נמצאה תלונה עם קוד ${id}`);

  const fields = {};

  if (body.empId !== undefined && body.empId !== null) {
    const empId = toId(body.empId, 'empId');
    const emp = await usersRepo.findById(empId);
    if (!emp) throw new HttpError(404, `לא נמצא עובד עם קוד ${empId}`);
    if (emp.role !== 2) throw new HttpError(400, `המשתמש ${empId} אינו עובד חברה (role=2)`);
    fields.empId = empId;
  }

  if (body.empDesc !== undefined) {
    if (!isNonEmptyString(body.empDesc)) throw new HttpError(400, 'empDesc לא יכול להיות ריק');
    fields.empDesc = String(body.empDesc).trim();
  }

  // עובד חייב להיות משויך לתלונה כדי לכתוב תגובה
  if (fields.empDesc && !fields.empId && !existing.empId) {
    throw new HttpError(400, 'לא ניתן לכתוב תגובה לתלונה שאינה משויכת לעובד (empId)');
  }

  // תגובה => סגירת התלונה, אלא אם נשלח במפורש completed=false
  if (body.completed !== undefined) {
    fields.completed = Boolean(body.completed) ? 1 : 0;
  } else if (fields.empDesc) {
    fields.completed = 1;
  }

  // תיקון תלונה קיימת ע"י המשתמש (לפני שנסגרה)
  if (body.desc !== undefined) {
    if (existing.completed) throw new HttpError(400, 'לא ניתן לערוך תלונה שכבר נסגרה');
    if (!isNonEmptyString(body.desc)) throw new HttpError(400, 'desc לא יכול להיות ריק');
    fields.desc = String(body.desc).trim();
  }
  if (body.stopNumber !== undefined && body.stopNumber !== null && body.stopNumber !== '') {
    fields.stopNumber = toId(body.stopNumber, 'stopNumber');
  }

  if (Object.keys(fields).length === 0) {
    throw new HttpError(400, 'לא נשלח אף שדה לעדכון (empId / empDesc / completed / desc / stopNumber)');
  }

  const updated = await complaintsRepo.update(id, fields);

  // המייל למשתמש נשלח רק כשנוספה תגובה חדשה והתלונה נסגרה
  let mail = { sent: false, reason: 'לא נדרשה שליחת מייל' };
  const answeredNow = Boolean(fields.empDesc) && updated.completed;

  if (answeredNow && updated.userEmail) {
    const { subject, text, html } = mailService.buildComplaintReplyEmail(updated);
    try {
      mail = await mailService.sendMail({ to: updated.userEmail, subject, text, html });
    } catch (err) {
      // כשל בשליחת מייל לא מפיל את העדכון עצמו - הוא מדווח בתשובה
      console.error('✖ שליחת המייל למתלונן נכשלה:', err.message);
      mail = { sent: false, error: err.message };
    }
  }

  return { complaint: updated, mail };
}

module.exports = {
  getOpenComplaints,
  getByUserId,
  getByEmpId,
  getById,
  addComplaint,
  updateComplaint,
};
