/** שגיאה עם קוד סטטוס - נתפסת ע"י ה-errorHandler */
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    if (details) this.details = details;
  }
}

/** עוטף פונקציית async כך ששגיאה בה תגיע ל-errorHandler ולא תפיל את השרת */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const isEmail = (v) => typeof v === 'string' && EMAIL_RE.test(v.trim());
const isDate = (v) => typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v) => typeof v === 'string' && TIME_RE.test(v);
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

/** ממיר ל-int חיובי או זורק 400 */
function toId(value, fieldName = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(400, `${fieldName} חייב להיות מספר שלם חיובי`);
  }
  return n;
}

/** 'true' / '1' / true  ->  true */
function toBool(value) {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null) return undefined;
  const s = String(value).toLowerCase();
  if (['true', '1', 'yes'].includes(s)) return true;
  if (['false', '0', 'no'].includes(s)) return false;
  return undefined;
}

/** בודק שכל השדות קיימים בגוף הבקשה */
function requireFields(body, fields) {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ''
  );
  if (missing.length) {
    throw new HttpError(400, `חסרים שדות חובה: ${missing.join(', ')}`);
  }
}

/** מחזיר טווח תאריכים: ברירת מחדל - השבוע האחרון */
function resolveDateRange(from, to) {
  const today = new Date();
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);

  const start = from === undefined || from === '' ? fmt(weekAgo) : String(from);
  const end = to === undefined || to === '' ? fmt(today) : String(to);

  if (!isDate(start) || !isDate(end)) {
    throw new HttpError(400, 'תאריכים חייבים להיות בפורמט YYYY-MM-DD');
  }
  if (start > end) {
    throw new HttpError(400, 'תאריך ההתחלה מאוחר מתאריך הסיום');
  }
  return { start, end, usedDefault: from === undefined && to === undefined };
}

module.exports = {
  HttpError,
  asyncHandler,
  isEmail,
  isDate,
  isTime,
  isNonEmptyString,
  toId,
  toBool,
  requireFields,
  resolveDateRange,
};
