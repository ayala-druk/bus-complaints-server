const pool = require('../db');

// שדות שמותר להחזיר ללקוח - בלי הסיסמה
const PUBLIC = 'id, email, phone, role';

// כל השאילתות עם פרמטרים (?) - הגנה מפני SQL Injection
async function findAll() {
  const [rows] = await pool.query(`SELECT ${PUBLIC} FROM users ORDER BY role, id`);
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${PUBLIC} FROM users WHERE id = ?`, [id]);
  return rows[0] || null;
}

/** כולל את הסיסמה המוצפנת - לשימוש פנימי בלוגין בלבד */
async function findByEmailWithPassword(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function existsByEmail(email) {
  const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  return rows.length > 0;
}

async function create({ email, password, phone = null, role = 3 }) {
  const [result] = await pool.query(
    'INSERT INTO users (email, password, phone, role) VALUES (?, ?, ?, ?)',
    [email, password, phone, role]
  );
  return findById(result.insertId);
}

/** עדכון חלקי - מעדכן רק את השדות שנשלחו */
async function update(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return findById(id);

  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  const values = keys.map((k) => fields[k]);

  const [result] = await pool.query(`UPDATE users SET ${setClause} WHERE id = ?`, [...values, id]);
  if (result.affectedRows === 0) return null;
  return findById(id);
}

/** רשימת העובדים ממוינת לפי מספר התלונות שטיפלו בהן (למנהל) */
async function findEmployeesByHandledComplaints() {
  const [rows] = await pool.query(`
    SELECT u.id,
           u.email,
           u.phone,
           COUNT(c.id)                                        AS totalAssigned,
           SUM(CASE WHEN c.completed = 1 THEN 1 ELSE 0 END)   AS closedComplaints,
           SUM(CASE WHEN c.completed = 0 THEN 1 ELSE 0 END)   AS openComplaints
    FROM users u
    LEFT JOIN complaint c ON c.empId = u.id
    WHERE u.role = 2
    GROUP BY u.id, u.email, u.phone
    ORDER BY closedComplaints DESC, totalAssigned DESC, u.id
  `);
  // SUM מחזיר DECIMAL/NULL - ממירים למספרים
  return rows.map((r) => ({
    ...r,
    totalAssigned: Number(r.totalAssigned) || 0,
    closedComplaints: Number(r.closedComplaints) || 0,
    openComplaints: Number(r.openComplaints) || 0,
  }));
}

module.exports = {
  findAll,
  findById,
  findByEmailWithPassword,
  existsByEmail,
  create,
  update,
  findEmployeesByHandledComplaints,
};
