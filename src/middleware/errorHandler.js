/** 404 - נתיב לא קיים */
function notFound(req, res) {
  res.status(404).json({
    error: 'נתיב לא נמצא',
    method: req.method,
    path: req.originalUrl,
    hint: 'רשימת נקודות הקצה זמינה ב-GET /',
  });
}

/** מרכז הטיפול בשגיאות - כל השגיאות מהאפליקציה מגיעות לכאן */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let status = err.status || 500;
  let message = err.message || 'שגיאת שרת פנימית';

  // תרגום שגיאות MySQL נפוצות להודעות ברורות
  switch (err.code) {
    case 'ER_DUP_ENTRY':
      status = 409;
      message = 'הערך כבר קיים במסד הנתונים (כפילות)';
      break;
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      status = 400;
      message = 'אחד המזהים שנשלחו אינו קיים במסד הנתונים';
      break;
    case 'ER_BAD_DB_ERROR':
      status = 500;
      message = 'מסד הנתונים לא קיים - יש להריץ npm run db:init';
      break;
    case 'ECONNREFUSED':
    case 'ER_ACCESS_DENIED_ERROR':
      status = 503;
      message = 'אין חיבור למסד הנתונים - בדוק ש-MySQL פועל ואת הפרטים בקובץ .env';
      break;
    default:
      break;
  }

  if (status >= 500) console.error('✖ שגיאה:', err);

  res.status(status).json({
    error: message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFound, errorHandler };
