const mysql = require('mysql2/promise');
const config = require('./config');

/**
 * Pool ולא חיבור בודד: הוא מנהל כמה חיבורים במקביל
 * ומחזיר חיבור לבריכה בסיום כל שאילתה.
 */
const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // מחזיר DATE / TIME כמחרוזות ('2026-07-30', '08:15:00') ולא כאובייקט Date,
  // כדי שלא יהיו הפתעות של אזורי זמן ב-JSON.
  dateStrings: true,
  charset: 'utf8mb4_unicode_ci',
});

async function assertConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
  } finally {
    conn.release();
  }
}

module.exports = pool;
module.exports.assertConnection = assertConnection;
