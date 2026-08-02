require('dotenv').config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 8080,

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'bus_complaints',
  },

  mail: {
    // כשהדגל כבוי - המייל לא נשלח בפועל אלא מודפס לקונסול (נוח לפיתוח)
    enabled: String(process.env.MAIL_ENABLED).toLowerCase() === 'true',
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.MAIL_PORT) || 587,
    secure: String(process.env.MAIL_SECURE).toLowerCase() === 'true',
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'Bus Complaints <no-reply@bus-complaints.local>',
  },

  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
};

module.exports = config;
