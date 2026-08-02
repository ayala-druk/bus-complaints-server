# 🚌 שרת תלונות תחבורה ציבורית

אפליקציית שרת (REST API) לניהול מעקב יעיל אחרי תלונות המשתמשים במערך התחבורה הציבורית.
מבוססת **Node.js + Express + MySQL**, כולל שליחת מיילים ב-**Nodemailer** והצפנת סיסמאות ב-**bcrypt**.

---

## תוכן העניינים

1. [התקנה והרצה](#התקנה-והרצה)
2. [מסד הנתונים](#מסד-הנתונים)
3. [משתמשי דמו](#משתמשי-דמו)
4. [מבנה הפרויקט](#מבנה-הפרויקט)
5. [תיעוד נקודות הקצה](#תיעוד-נקודות-הקצה)
6. [שליחת מייל](#שליחת-מייל)
7. [הערות ותוספות מעל האיפיון](#הערות-ותוספות-מעל-האיפיון)

---

## התקנה והרצה

### דרישות מוקדמות

- **Node.js** גרסה 18 ומעלה
- **MySQL Server 8** (או MariaDB) + **MySQL Workbench** (נוח לצפייה בטבלאות)

### שלבי ההתקנה

```bash
# 1. התקנת החבילות
npm install

# 2. הגדרת משתני הסביבה - העתקת קובץ הדוגמה ועריכתו
cp .env.example .env
#    יש למלא ב-.env את DB_USER ו-DB_PASSWORD של ה-MySQL שלך

# 3. הקמת מסד הנתונים + נתוני דמו
npm run db:init
#    לחלופין, ישירות מה-MySQL:  mysql -u root -p < db/schema.sql

# 4. הרצת השרת
npm start
#    לפיתוח (רענון אוטומטי בכל שמירה):
npm run dev
```

השרת עולה בכתובת **http://localhost:8080**.
פנייה ל-`GET /` מחזירה את רשימת כל נקודות הקצה.

בדיקת ה-API: הקובץ `requests.http` מכיל בקשה מוכנה לכל נקודת קצה
(תוסף **REST Client** ל-VS Code), או לחלופין Postman.

### קובץ .env

| משתנה | הסבר |
|---|---|
| `PORT` | פורט השרת (ברירת מחדל 8080) |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | פרטי החיבור ל-MySQL |
| `BCRYPT_ROUNDS` | עוצמת הצפנת הסיסמאות |
| `MAIL_ENABLED` | `false` = מיילים רק מודפסים לקונסול (מומלץ בפיתוח), `true` = שליחה אמיתית |
| `MAIL_HOST` / `MAIL_PORT` / `MAIL_USER` / `MAIL_PASS` / `MAIL_FROM` | פרטי חשבון ה-SMTP |

---

## מסד הנתונים

שם המסד: `bus_complaints`. שלוש טבלאות:

### users

| שדה | טיפוס | הערות |
|---|---|---|
| `id` | INT PK AI | |
| `email` | VARCHAR(120) UNIQUE | שם המשתמש בהתחברות |
| `password` | VARCHAR(255) | מוצפן ב-bcrypt (לא נשמר כטקסט גלוי) |
| `phone` | VARCHAR(20) | |
| `role` | TINYINT | **1 = מנהל, 2 = עובד חברה, 3 = משתמש** |

### bus

| שדה | טיפוס | הערות |
|---|---|---|
| `id` | INT PK AI | |
| `number` | VARCHAR(10) | מספר הקו |
| `from` | VARCHAR(100) | מוצא |
| `to` | VARCHAR(100) | יעד |

### complaint

| שדה | טיפוס | הערות |
|---|---|---|
| `id` | INT PK AI | |
| `busId` | INT FK → bus | |
| `stopNumber` | INT | מספר התחנה |
| `date` | DATE | תאריך האירוע |
| `time` | TIME | שעת האירוע |
| `desc` | TEXT | תיאור התלונה |
| `userId` | INT FK → users | המתלונן |
| `empId` | INT FK → users | העובד המטפל (NULL = טרם שויך) |
| `empDesc` | TEXT | תגובת העובד |
| `completed` | BOOLEAN | `true` = התלונה טופלה ונסגרה |

**התייחסויות בין הטבלאות:** `complaint.busId → bus.id`, `complaint.userId → users.id`,
`complaint.empId → users.id` (עובד עם `role = 2`).
כשעובד כותב תגובה, `empDesc` מתעדכן ו-`completed` הופך ל-`true` — ואז נשלח מייל אוטומטי למתלונן.

---

## משתמשי דמו

הסיסמה של **כל** משתמשי הדמו: `123456`

| תפקיד | מייל | role |
|---|---|---|
| מנהל | `manager@egged.co.il` | 1 |
| עובד | `yossi.emp@egged.co.il` | 2 |
| עובד | `rina.emp@egged.co.il` | 2 |
| עובד | `dani.emp@egged.co.il` | 2 |
| משתמש | `avi.cohen@gmail.com` | 3 |
| משתמש | `sara.levi@gmail.com` | 3 |
| משתמש | `moshe.b@walla.co.il` | 3 |
| משתמש | `tamar.f@gmail.com` | 3 |

נטענות 8 שורות ל-`bus` ו-15 תלונות (פתוחות וסגורות), עם תאריכים יחסיים ל-*היום*
כך שברירת המחדל "תלונות השבוע האחרון" תמיד תחזיר נתונים.

---

## מבנה הפרויקט

```
bus-complaints-server/
├── db/
│   ├── schema.sql          יצירת המסד, הטבלאות ונתוני הדמו
│   └── init.js             npm run db:init - הרצת schema.sql מתוך node
├── src/
│   ├── server.js           נקודת הכניסה: בדיקת חיבור למסד + הרמת השרת
│   ├── app.js              הגדרת Express, middlewares, חיבור הראוטים
│   ├── db.js               Connection Pool ל-MySQL (mysql2/promise)
│   ├── config/index.js     קריאת משתני הסביבה למקום אחד
│   ├── routes/index.js     מיפוי הנתיבים בדיוק לפי האיפיון
│   ├── controllers/        קריאת הבקשה, ולידציה בסיסית, החזרת תשובה
│   ├── services/           לוגיקה עסקית (כולל שליחת המייל)
│   ├── repositories/       שכבת הגישה לנתונים - כל שאילתות ה-SQL
│   ├── middleware/         טיפול מרוכז בשגיאות ו-404
│   └── utils/helpers.js    כלי עזר: ולידציות, HttpError, asyncHandler
├── requests.http           בקשות מוכנות לבדיקת כל נקודת קצה
├── .env.example
└── package.json
```

**למה חלוקה לשכבות?** `routes → controllers → services → repositories`.
כל ה-SQL מרוכז בתיקיית `repositories`, ולכן החלפה או שינוי של המסד לא נוגעים בשאר הקוד;
הלוגיקה העסקית ב-`services` נבדקת בנפרד; והקונטרולרים נשארים קצרים וקריאים.

---

## תיעוד נקודות הקצה

כל התשובות בפורמט JSON. בשגיאה מוחזר `{ "error": "..." }` עם קוד סטטוס מתאים
(400 נתונים לא תקינים, 401 התחברות שגויה, 404 לא נמצא, 409 כפילות, 503 אין מסד נתונים).

### משתמשים

| Method | נתיב | תיאור | מידע מהלקוח |
|---|---|---|---|
| GET | `/getAllUsers` | שליפת רשימת המשתמשים המלאה | אין |
| GET | `/getUserById/:id` | משתמש בודד *(תוספת נוחות)* | PARAMS: קוד משתמש |
| POST | `/addUser` | הוספת משתמש לטבלה (רישום) | BODY: אובייקט של משתמש חדש |
| POST | `/login` | שליפת משתמש קיים ע"פ אימייל וסיסמה | BODY: `email` + `password` |
| PUT | `/updateUser/:id` | עדכון פרטי משתמש קיים | PARAMS: קוד המשתמש, BODY: השדות לעדכון |

```jsonc
// POST /addUser
{ "email": "new.user@gmail.com", "password": "123456", "phone": "050-1234567", "role": 3 }

// POST /login  ->  200
{ "message": "התחברות בוצעה בהצלחה",
  "user": { "id": 5, "email": "avi.cohen@gmail.com", "phone": "050-5556677", "role": 3, "roleName": "משתמש" } }
```

> ב-`/updateUser` מותר לעדכן `email`, `password`, `phone`, `role` — כל שדה בנפרד.
> סיסמה חדשה מוצפנת אוטומטית. שדה הסיסמה **לעולם** לא מוחזר בתשובה.

### תלונות

| Method | נתיב | תיאור | מידע מהלקוח |
|---|---|---|---|
| GET | `/getAllComplaints` | תלונות **פתוחות** לפי טווח תאריכים | QUERY (אופציונלי): `from`, `to` |
| GET | `/getComplaintsByUserId/:userId` | תלונות לפי קוד משתמש | PARAMS: קוד המשתמש, QUERY: `completed=true` |
| GET | `/getComplaintsByEmpId/:empId` | תלונות לפי קוד עובד חברה | PARAMS: קוד העובד |
| GET | `/getComplaintById/:id` | תלונה בודדת לפי קוד | PARAMS: קוד התלונה |
| POST | `/addComplaint` | הוספת תלונה לטבלה | BODY: אובייקט של תלונה חדשה |
| PUT | `/updateComplaint/:id` | שיוך לעובד, תגובה וסגירת תלונה | PARAMS: קוד התלונה, BODY: השדות לעדכון |

- **`/getAllComplaints` ללא פרמטרים** מחזיר את התלונות הפתוחות של **השבוע האחרון** (ברירת המחדל שבאיפיון).
  התשובה מכילה את הטווח שבפועל נבחר: `{ "from": "...", "to": "...", "defaultRange": true, "count": n, "complaints": [...] }`
- **`?completed=true`** מחזיר רק תלונות שהטיפול בהן הושלם, `?completed=false` רק פתוחות, בלי הפרמטר — הכול.
- כל תלונה מוחזרת מועשרת בפרטי הקו והמתלונן (`busNumber`, `busFrom`, `busTo`, `userEmail`, `empEmail`) —
  כדי שהלקוח לא יצטרך לבצע קריאות נוספות.

```jsonc
// POST /addComplaint
{ "busId": 1, "stopNumber": 21001, "date": "2026-07-29", "time": "08:15",
  "desc": "הנהג לא עצר בתחנה למרות שסימנתי לו.", "userId": 5 }

// PUT /updateComplaint/1   - תגובה שסוגרת את התלונה ושולחת מייל למתלונן
{ "empId": 2, "empDesc": "הנהג תודרך מחדש. מתנצלים על אי הנוחות." }

// התשובה כוללת גם את סטטוס שליחת המייל
{ "message": "התלונה עודכנה בהצלחה",
  "complaint": { "id": 1, "completed": true, "empDesc": "...", "...": "..." },
  "mail": { "sent": true, "to": "avi.cohen@gmail.com", "subject": "תלונה מספר 1 - התקבלה תגובה" } }
```

**חוקי העדכון:** אין לכתוב תגובה לתלונה שאינה משויכת לעובד; `empId` חייב להיות משתמש עם `role = 2`;
תלונה שנסגרה אינה ניתנת לעריכה ע"י המשתמש; שליחת `empDesc` סוגרת אוטומטית את התלונה
(אלא אם נשלח במפורש `"completed": false`).

### נקודות קצה שכוללות לוגיקה (מסכי המנהל)

| Method | נתיב | תיאור |
|---|---|---|
| GET | `/get5WorstBuses` | 5 הקווים שיש עליהם את מספר התלונות הרב ביותר |
| GET | `/getBestBuses` | הקווים שאין עליהם תלונות כלל |
| GET | `/getAllEmps` | רשימת העובדים ממוינת לפי מספר התלונות שטופלו |

```jsonc
// GET /get5WorstBuses
{ "count": 5, "buses": [ { "id": 3, "number": "402", "from": "בני ברק - כהנמן",
                           "to": "ירושלים - בר אילן", "complaintsCount": 4 } ] }

// GET /getAllEmps
{ "count": 3, "employees": [ { "id": 2, "email": "yossi.emp@egged.co.il", "phone": "052-2223344",
                               "totalAssigned": 3, "closedComplaints": 3, "openComplaints": 0 } ] }
```

הסטטיסטיקות מחושבות ב-**SQL** (`JOIN` + `GROUP BY` + `COUNT`) ולא בקוד — כך המסד עושה את העבודה
ולא מועברים כל הנתונים לשרת סתם. `getBestBuses` משתמש ב-`LEFT JOIN ... WHERE c.id IS NULL`.

### שליחת מייל

| Method | נתיב | BODY |
|---|---|---|
| POST | `/sendEmail` | `{ "to": "...", "subject": "...", "text": "..." }` |
| POST | `/sendHTMLEmail` | `{ "to": "...", "subject": "...", "html": "<div>...</div>" }` |

---

## שליחת מייל

השליחה מתבצעת ב-**Nodemailer** מתוך `src/services/mail.service.js`.

- כש-`MAIL_ENABLED=false` (ברירת המחדל) המייל **לא** נשלח בפועל אלא מודפס לקונסול.
  כך אפשר לפתח ולבדוק את כל הזרימה בלי חשבון SMTP, והתשובה מסומנת ב-`"dryRun": true`.
- להפעלה אמיתית עם Gmail:
  1. יש להפעיל אימות דו-שלבי בחשבון Google.
  2. לייצר **App Password** (סיסמת אפליקציה) בן 16 תווים.
  3. למלא ב-`.env`: `MAIL_ENABLED=true`, `MAIL_USER` = כתובת ה-Gmail, `MAIL_PASS` = סיסמת האפליקציה.
- המייל האוטומטי למתלונן נשלח בתבנית HTML מעוצבת (RTL) עם מספר התלונה, פרטי הקו,
  תוכן התלונה ותגובת הנציג.
- כשל בשליחת המייל **לא** מפיל את עדכון התלונה — הוא מדווח בשדה `mail` שבתשובה.

---

## הערות ותוספות מעל האיפיון

1. **שדה `userId` בטבלת `complaint`** — לא הופיע ברשימת השדות שבאיפיון, אבל הוא הכרחי:
   בלעדיו אין דרך לממש `getComplaintsByUserId` ואין למי לשלוח את המייל. הוספתי אותו כמפתח זר ל-`users`.
2. **סיסמאות מוצפנות** ב-bcrypt במקום טקסט גלוי, וההשוואה נעשית ב-`/login` בעזרת `bcrypt.compare`.
   שדה הסיסמה לא מוחזר באף תשובה.
3. **מילים שמורות ב-MySQL** — `desc`, `from`, `to` הן מילים שמורות, ולכן בכל השאילתות הן עטופות
   בגרשיים אחוריים: `` c.`desc` ``.
4. **הגנה מפני SQL Injection** — כל השאילתות פרמטריות (`?`), אף ערך מהלקוח לא משורשר לתוך מחרוזת SQL.
   שדות לעדכון עוברים דרך whitelist.
5. **`dateStrings: true`** ב-Pool — כדי ש-DATE/TIME יחזרו כמחרוזות (`"2026-07-29"`, `"08:15:00"`)
   ולא כאובייקט `Date` שמזיז אזורי זמן ב-JSON.
6. **`getComplaintById`** — באיפיון התיאור שלו הועתק בטעות מהשורה שלפניו ("לפי קוד עובד");
   מומש כפי שנגזר מהנתיב ומהפרמטר: תלונה בודדת לפי קוד תלונה.
7. **`/login`** — באיפיון נכתב "אובייקט שמכיל username ו-email"; מומש `email` + `password`
   (שדה ה-username בפועל הוא המייל), ולנוחות השרת מקבל גם `username` כשם נרדף ל-`email`.
8. **תוספות קטנות שאינן באיפיון:** `GET /` עם רשימת נקודות הקצה, `GET /getUserById/:id`,
   שדה `roleName` לנוחות התצוגה, ופרמטר `?limit=` ל-`get5WorstBuses`.
9. **אין שכבת אימות (JWT/הרשאות)** — לא נדרשה באיפיון. אם תרצה להמשיך ולשדרג:
   הוספת JWT ב-`/login` ומידלוור שמאמת את ה-`role` בנקודות הקצה של העובד והמנהל
   היא ההרחבה הטבעית הבאה.
