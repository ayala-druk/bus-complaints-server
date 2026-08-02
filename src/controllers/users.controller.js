const usersService = require('../services/users.service');
const { asyncHandler, toId, requireFields } = require('../utils/helpers');

// GET /getAllUsers
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await usersService.getAll();
  res.json({ count: users.length, users });
});

// GET /getUserById/:id   (תוספת נוחות, מעל האיפיון)
const getUserById = asyncHandler(async (req, res) => {
  const user = await usersService.getById(toId(req.params.id));
  res.json(user);
});

// POST /addUser   -> רישום
const addUser = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const user = await usersService.register(req.body);
  res.status(201).json({ message: 'המשתמש נרשם בהצלחה', user });
});

// POST /login
const login = asyncHandler(async (req, res) => {
  // באיפיון נכתב username - מקבלים גם אותו וגם email
  const email = req.body.email ?? req.body.username;
  const user = await usersService.login({ email, password: req.body.password });
  res.json({ message: 'התחברות בוצעה בהצלחה', user });
});

// PUT /updateUser/:id
const updateUser = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(toId(req.params.id), req.body);
  res.json({ message: 'הפרטים עודכנו בהצלחה', user });
});

module.exports = { getAllUsers, getUserById, addUser, login, updateUser };
