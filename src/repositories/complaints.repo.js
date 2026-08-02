const pool = require('../db');

/**
 * שאילתת הבסיס: תלונה + פרטי הקו + פרטי המתלונן + מייל העובד המטפל.
 * שמות desc / from / to הם מילים שמורות ב-MySQL ולכן חייבים גרשיים אחוריים.
 */
const BASE_SELECT = `
  SELECT c.id,
         c.busId,
         c.stopNumber,
         c.date,
         c.time,
         c.\`desc\`,
         c.userId,
         c.empId,
         c.empDesc,
         c.completed,
         b.number  AS busNumber,
         b.\`from\` AS busFrom,
         b.\`to\`   AS busTo,
         u.email   AS userEmail,
         u.phone   AS userPhone,
         e.email   AS empEmail
  FROM complaint c
  JOIN bus b        ON b.id = c.busId
  LEFT JOIN users u ON u.id = c.userId
  LEFT JOIN users e ON e.id = c.empId
`;

const ORDER = ' ORDER BY c.date DESC, c.time DESC, c.id DESC';

/** TINYINT(1) חוזר כ-0/1 - ממירים ל-boolean אמיתי */
const mapRow = (row) => (row ? { ...row, completed: Boolean(row.completed) } : row);
const mapRows = (rows) => rows.map(mapRow);

/** תלונות פתוחות בטווח תאריכים (ברירת המחדל של הטווח נקבעת בשכבת השירות) */
async function findOpen({ start, end }) {
  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE c.completed = 0 AND c.date BETWEEN ? AND ? ${ORDER}`,
    [start, end]
  );
  return mapRows(rows);
}

/** התלונות של משתמש מסוים. onlyCompleted=true -> רק תלונות שהטיפול בהן הושלם */
async function findByUserId(userId, onlyCompleted) {
  let sql = `${BASE_SELECT} WHERE c.userId = ?`;
  const params = [userId];

  if (onlyCompleted === true) sql += ' AND c.completed = 1';
  else if (onlyCompleted === false) sql += ' AND c.completed = 0';

  const [rows] = await pool.query(sql + ORDER, params);
  return mapRows(rows);
}

/** התלונות שהוקצו לעובד (טיפל בהן או משויכות אליו) */
async function findByEmpId(empId) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE c.empId = ? ${ORDER}`, [empId]);
  return mapRows(rows);
}

async function findById(id) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE c.id = ?`, [id]);
  return mapRow(rows[0]) || null;
}

async function create({ busId, stopNumber = null, date, time, desc, userId }) {
  const [result] = await pool.query(
    `INSERT INTO complaint (busId, stopNumber, date, time, \`desc\`, userId, completed)
     VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
    [busId, stopNumber, date, time, desc, userId]
  );
  return findById(result.insertId);
}

/** עדכון חלקי. המפתחות מגיעים מ-whitelist בשכבת השירות */
async function update(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return findById(id);

  const setClause = keys.map((k) => `\`${k}\` = ?`).join(', ');
  const values = keys.map((k) => fields[k]);

  const [result] = await pool.query(`UPDATE complaint SET ${setClause} WHERE id = ?`, [
    ...values,
    id,
  ]);
  if (result.affectedRows === 0) return null;
  return findById(id);
}

// ---------- סטטיסטיקות למנהל ----------

/** 5 הקווים עם מספר התלונות הרב ביותר */
async function findWorstBuses(limit = 5) {
  const [rows] = await pool.query(
    `SELECT b.id,
            b.number,
            b.\`from\`  AS \`from\`,
            b.\`to\`    AS \`to\`,
            COUNT(c.id) AS complaintsCount
     FROM bus b
     JOIN complaint c ON c.busId = b.id
     GROUP BY b.id, b.number, b.\`from\`, b.\`to\`
     ORDER BY complaintsCount DESC, b.number
     LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({ ...r, complaintsCount: Number(r.complaintsCount) }));
}

/** קווים שאין עליהם תלונות כלל */
async function findBusesWithoutComplaints() {
  const [rows] = await pool.query(
    `SELECT b.id, b.number, b.\`from\` AS \`from\`, b.\`to\` AS \`to\`, 0 AS complaintsCount
     FROM bus b
     LEFT JOIN complaint c ON c.busId = b.id
     WHERE c.id IS NULL
     ORDER BY b.number`
  );
  return rows;
}

module.exports = {
  findOpen,
  findByUserId,
  findByEmpId,
  findById,
  create,
  update,
  findWorstBuses,
  findBusesWithoutComplaints,
};
