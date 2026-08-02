const app = require('./app');
const config = require('./config');
const pool = require('./db');

async function start() {
  try {
    await pool.assertConnection();
    console.log(`✔ מחובר למסד הנתונים "${config.db.database}" (${config.db.host})`);
  } catch (err) {
    console.error('✖ אין חיבור למסד הנתונים:', err.message);
    console.error('  ודא ש-MySQL פועל, שהפרטים ב-.env נכונים, ושהרצת: npm run db:init');
  }

  app.listen(config.port, () => {
    console.log(`🚌 השרת עלה: http://localhost:${config.port}`);
    console.log(`   שליחת מיילים: ${config.mail.enabled ? 'מופעלת' : 'כבויה (הדפסה לקונסול)'}`);
  });
}

start();

// סגירה מסודרת
['SIGINT', 'SIGTERM'].forEach((signal) =>
  process.on(signal, async () => {
    console.log('\nסוגר את השרת...');
    await pool.end().catch(() => {});
    process.exit(0);
  })
);
