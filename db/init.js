/**
 * npm run db:init
 * מריץ את db/schema.sql (יצירת המסד, הטבלאות ונתוני הדמו).
 * שימו לב: הסקריפט מוחק את המסד הקיים ובונה אותו מחדש.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../src/config');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true, // נדרש כדי להריץ קובץ שלם
  });

  try {
    await conn.query(sql);
    console.log(`✔ המסד "${config.db.database}" נוצר ואוכלס בנתוני דמו.`);
    console.log('  הסיסמה של כל משתמשי הדמו: 123456');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('✖ שגיאה בהקמת המסד:', err.message);
  process.exit(1);
});
