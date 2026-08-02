const express = require('express');
const users = require('../controllers/users.controller');
const complaints = require('../controllers/complaints.controller');
const stats = require('../controllers/stats.controller');
const email = require('../controllers/email.controller');

const router = express.Router();

// ------------------- users -------------------
router.get('/getAllUsers', users.getAllUsers);
router.get('/getUserById/:id', users.getUserById);
router.post('/addUser', users.addUser);
router.post('/login', users.login);
router.put('/updateUser/:id', users.updateUser);

// ----------------- complaints ----------------
router.get('/getAllComplaints', complaints.getAllComplaints);
router.get('/getComplaintsByUserId/:userId', complaints.getComplaintsByUserId);
router.get('/getComplaintsByEmpId/:empId', complaints.getComplaintsByEmpId);
router.get('/getComplaintById/:id', complaints.getComplaintById);
router.post('/addComplaint', complaints.addComplaint);
router.put('/updateComplaint/:id', complaints.updateComplaint);

// ------------- נקודות קצה עם לוגיקה (מנהל) -------------
router.get('/get5WorstBuses', stats.get5WorstBuses);
router.get('/getBestBuses', stats.getBestBuses);
router.get('/getAllEmps', stats.getAllEmps);

// ------------------ שליחת מייל ----------------
router.post('/sendEmail', email.sendEmail);
router.post('/sendHTMLEmail', email.sendHTMLEmail);

module.exports = router;
