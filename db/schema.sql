-- ============================================================
--  bus_complaints  |  מסד הנתונים של אתר תלונות התחבורה
--  יצירת המסד + הטבלאות + נתוני דמו
--  הרצה: mysql -u root -p < db/schema.sql     (או: npm run db:init)
-- ============================================================

DROP DATABASE IF EXISTS bus_complaints;
CREATE DATABASE bus_complaints
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE bus_complaints;

-- ------------------------------------------------------------
-- users : role -> 1 = מנהל , 2 = עובד חברה , 3 = משתמש
-- ------------------------------------------------------------
CREATE TABLE users (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  email    VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,          -- מוצפן ב-bcrypt
  phone    VARCHAR(20),
  role     TINYINT NOT NULL DEFAULT 3,
  CONSTRAINT chk_role CHECK (role IN (1, 2, 3))
);

-- ------------------------------------------------------------
-- bus : קווי האוטובוס
-- ------------------------------------------------------------
CREATE TABLE bus (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(10)  NOT NULL,
  `from` VARCHAR(100) NOT NULL,
  `to`   VARCHAR(100) NOT NULL
);

-- ------------------------------------------------------------
-- complaint
--  * שדה userId לא הופיע באיפיון, אבל הוא הכרחי:
--    בלעדיו אין דרך לממש getComplaintsByUserId ואין למי לשלוח מייל.
--  * empDesc + completed=1 => התלונה טופלה ונסגרה.
-- ------------------------------------------------------------
CREATE TABLE complaint (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  busId      INT  NOT NULL,
  stopNumber INT,
  date       DATE NOT NULL,
  time       TIME NOT NULL,
  `desc`     TEXT NOT NULL,
  userId     INT  NOT NULL,
  empId      INT  NULL,
  empDesc    TEXT NULL,
  completed  BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_complaint_bus  FOREIGN KEY (busId)  REFERENCES bus(id),
  CONSTRAINT fk_complaint_user FOREIGN KEY (userId) REFERENCES users(id),
  CONSTRAINT fk_complaint_emp  FOREIGN KEY (empId)  REFERENCES users(id)
);

CREATE INDEX idx_complaint_open ON complaint (completed, date);
CREATE INDEX idx_complaint_user ON complaint (userId);
CREATE INDEX idx_complaint_emp  ON complaint (empId);
CREATE INDEX idx_complaint_bus  ON complaint (busId);

-- ============================================================
--  נתוני דמו  (הסיסמה של כל המשתמשים: 123456)
-- ============================================================
INSERT INTO users (email, password, phone, role) VALUES
  ('manager@egged.co.il',  '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '050-1112233', 1),
  ('yossi.emp@egged.co.il', '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '052-2223344', 2),
  ('rina.emp@egged.co.il',  '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '053-3334455', 2),
  ('dani.emp@egged.co.il',  '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '054-4445566', 2),
  ('avi.cohen@gmail.com',   '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '050-5556677', 3),
  ('sara.levi@gmail.com',   '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '058-6667788', 3),
  ('moshe.b@walla.co.il',   '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '052-7778899', 3),
  ('tamar.f@gmail.com',     '$2b$10$xF9Vvsryn4zzHHA1gIopmeGtRWaStoxc98X23jhn8B24SmE0p86xu', '054-8889900', 3);

INSERT INTO bus (number, `from`, `to`) VALUES
  ('51',  'בני ברק - קרית הרצוג', 'תל אביב - רכבת מרכזית'),
  ('82',  'בני ברק - ר'' עקיבא',  'ירושלים - תחנה מרכזית'),
  ('402', 'בני ברק - כהנמן',      'ירושלים - בר אילן'),
  ('64',  'רמת גן - בורסה',       'תל אביב - יפו'),
  ('5',   'תל אביב - רכבת מרכזית','תל אביב - אוניברסיטה'),
  ('126', 'פתח תקווה - קרית מטלון','בני ברק - מרכזית'),
  ('240', 'בני ברק - ז''בוטינסקי','אשדוד - סיטי'),
  ('18',  'חולון - קרית שרת',     'בת ים - רוטשילד');

-- תלונות: חלקן פתוחות, חלקן טופלו ונסגרו.
-- התאריכים יחסיים ל-CURDATE() כדי שברירת המחדל (שבוע אחרון) תמיד תחזיר נתונים.
INSERT INTO complaint (busId, stopNumber, date, time, `desc`, userId, empId, empDesc, completed) VALUES
  (1, 21001, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  '07:45:00', 'הקו לא הגיע כלל, חיכיתי 40 דקות בתחנה.',            5, NULL, NULL, FALSE),
  (1, 21001, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  '08:10:00', 'הנהג לא עצר בתחנה למרות שסימנתי לו.',                6, NULL, NULL, FALSE),
  (1, 21055, DATE_SUB(CURDATE(), INTERVAL 3 DAY),  '17:20:00', 'האוטובוס היה מלוכלך מאוד ומיזוג לא עבד.',            7, 2,    'הועבר לטיפול מחלקת אחזקה, הרכב נכנס לניקוי יסודי.', TRUE),
  (2, 22310, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  '06:30:00', 'הנהג נהג במהירות מופרזת בכביש 4.',                   5, 3,    'נערך תחקיר עם הנהג וניתנה לו אזהרה.',              TRUE),
  (2, 22310, DATE_SUB(CURDATE(), INTERVAL 4 DAY),  '09:05:00', 'הקו יצא 15 דקות לפני הזמן ופספסתי אותו.',            8, NULL, NULL, FALSE),
  (2, 22488, DATE_SUB(CURDATE(), INTERVAL 6 DAY),  '19:40:00', 'אין מקום לעגלת תינוק, הנהג סירב להוריד רמפה.',       6, 2,    'הנהג תודרך מחדש בנוהל נגישות.',                    TRUE),
  (3, 23100, CURDATE(),                            '13:15:00', 'המזגן לא עבד לאורך כל הנסיעה לירושלים.',             7, NULL, NULL, FALSE),
  (3, 23100, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  '22:50:00', 'הנסיעה האחרונה בוטלה בלי הודעה מוקדמת.',             5, NULL, NULL, FALSE),
  (3, 23207, DATE_SUB(CURDATE(), INTERVAL 9 DAY),  '11:00:00', 'הנהג לא קיבל כרטיס רב-קו של סטודנט.',                8, 4,    'הובהר לנהג נוהל תיקוף רב-קו, המשתמש קיבל התנצלות.', TRUE),
  (3, 23207, DATE_SUB(CURDATE(), INTERVAL 12 DAY), '15:30:00', 'הקו נסע במסלול שונה מהמפורסם באפליקציה.',            6, NULL, NULL, FALSE),
  (4, 24011, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  '18:05:00', 'צפיפות בלתי נסבלת בשעת העומס.',                      7, NULL, NULL, FALSE),
  (4, 24011, DATE_SUB(CURDATE(), INTERVAL 20 DAY), '08:45:00', 'הנהג דיבר בטלפון במהלך הנסיעה.',                      5, 3,    'ננקטו צעדים משמעתיים מול הנהג.',                   TRUE),
  (5, 25400, DATE_SUB(CURDATE(), INTERVAL 3 DAY),  '10:25:00', 'דלת אחורית לא נפתחה בתחנה.',                          8, 4,    'בוצע תיקון לדלת האחורית באוטובוס.',                TRUE),
  (6, 26777, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  '07:05:00', 'הקו איחר 25 דקות שלושה ימים ברצף.',                   6, NULL, NULL, FALSE),
  (7, 27050, DATE_SUB(CURDATE(), INTERVAL 30 DAY), '16:40:00', 'לא הייתה כתובית של יעד הקו על השלט הקדמי.',           7, 2,    'השלט תוקן והרכב חזר לשירות.',                       TRUE);
