const bcrypt = require('bcryptjs');
const usersRepo = require('../repositories/users.repo');
const config = require('../config');
const { HttpError, isEmail, isNonEmptyString } = require('../utils/helpers');

const ROLES = { MANAGER: 1, EMPLOYEE: 2, USER: 3 };
const ROLE_NAMES = { 1: 'מנהל', 2: 'עובד חברה', 3: 'משתמש' };

const withRoleName = (user) =>
  user ? { ...user, roleName: ROLE_NAMES[user.role] || 'לא ידוע' } : user;

async function getAll() {
  const users = await usersRepo.findAll();
  return users.map(withRoleName);
}

async function getById(id) {
  const user = await usersRepo.findById(id);
  if (!user) throw new HttpError(404, `לא נמצא משתמש עם קוד ${id}`);
  return withRoleName(user);
}

/** רישום משתמש חדש */
async function register({ email, password, phone, role }) {
  if (!isEmail(email)) throw new HttpError(400, 'כתובת מייל לא תקינה');
  if (!isNonEmptyString(password) || password.length < 6) {
    throw new HttpError(400, 'הסיסמה חייבת לכלול 6 תווים לפחות');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await usersRepo.existsByEmail(normalizedEmail)) {
    throw new HttpError(409, 'כתובת המייל כבר רשומה במערכת');
  }

  const roleValue = role === undefined ? ROLES.USER : Number(role);
  if (![1, 2, 3].includes(roleValue)) {
    throw new HttpError(400, 'role חייב להיות 1 (מנהל), 2 (עובד) או 3 (משתמש)');
  }

  const hashed = await bcrypt.hash(String(password), config.bcryptRounds);
  const created = await usersRepo.create({
    email: normalizedEmail,
    password: hashed,
    phone: phone || null,
    role: roleValue,
  });
  return withRoleName(created);
}

/** התחברות לפי מייל וסיסמה */
async function login({ email, password }) {
  if (!isEmail(email) || !isNonEmptyString(password)) {
    throw new HttpError(400, 'יש לשלוח email ו-password תקינים');
  }

  const user = await usersRepo.findByEmailWithPassword(email.trim().toLowerCase());
  // אותה הודעה לשני המקרים - כדי לא לחשוף אילו כתובות רשומות במערכת
  if (!user) throw new HttpError(401, 'מייל או סיסמה שגויים');

  const ok = await bcrypt.compare(String(password), user.password);
  if (!ok) throw new HttpError(401, 'מייל או סיסמה שגויים');

  const { password: _ignored, ...safe } = user;
  return withRoleName(safe);
}

/** עדכון פרטים אישיים (whitelist של שדות מותרים) */
async function updateUser(id, body) {
  const fields = {};

  if (body.email !== undefined) {
    if (!isEmail(body.email)) throw new HttpError(400, 'כתובת מייל לא תקינה');
    const normalized = body.email.trim().toLowerCase();
    const existing = await usersRepo.findByEmailWithPassword(normalized);
    if (existing && existing.id !== id) {
      throw new HttpError(409, 'כתובת המייל כבר רשומה למשתמש אחר');
    }
    fields.email = normalized;
  }

  if (body.phone !== undefined) fields.phone = body.phone || null;

  if (body.password !== undefined) {
    if (String(body.password).length < 6) {
      throw new HttpError(400, 'הסיסמה חייבת לכלול 6 תווים לפחות');
    }
    fields.password = await bcrypt.hash(String(body.password), config.bcryptRounds);
  }

  if (body.role !== undefined) {
    const roleValue = Number(body.role);
    if (![1, 2, 3].includes(roleValue)) {
      throw new HttpError(400, 'role חייב להיות 1, 2 או 3');
    }
    fields.role = roleValue;
  }

  if (Object.keys(fields).length === 0) {
    throw new HttpError(400, 'לא נשלח אף שדה לעדכון (email / password / phone / role)');
  }

  const updated = await usersRepo.update(id, fields);
  if (!updated) throw new HttpError(404, `לא נמצא משתמש עם קוד ${id}`);
  return withRoleName(updated);
}

/** רשימת העובדים ממוינת לפי מספר התלונות שטופלו - למנהל */
async function getEmployeesStats() {
  return usersRepo.findEmployeesByHandledComplaints();
}

module.exports = { ROLES, getAll, getById, register, login, updateUser, getEmployeesStats };
