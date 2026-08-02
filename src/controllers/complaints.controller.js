const complaintsService = require('../services/complaints.service');
const { asyncHandler, toId, toBool } = require('../utils/helpers');

// GET /getAllComplaints?from=YYYY-MM-DD&to=YYYY-MM-DD
// ללא פרמטרים -> התלונות הפתוחות של השבוע האחרון
const getAllComplaints = asyncHandler(async (req, res) => {
  const from = req.query.from ?? req.query.start ?? req.query.startDate;
  const to = req.query.to ?? req.query.end ?? req.query.endDate;

  const { range, complaints } = await complaintsService.getOpenComplaints({ from, to });
  res.json({
    from: range.start,
    to: range.end,
    defaultRange: range.usedDefault, // true = הוחזרו תלונות השבוע האחרון
    count: complaints.length,
    complaints,
  });
});

// GET /getComplaintsByUserId/:userId?completed=true
const getComplaintsByUserId = asyncHandler(async (req, res) => {
  const userId = toId(req.params.userId, 'userId');
  const onlyCompleted = toBool(req.query.completed);
  const complaints = await complaintsService.getByUserId(userId, onlyCompleted);
  res.json({ userId, onlyCompleted: onlyCompleted ?? 'all', count: complaints.length, complaints });
});

// GET /getComplaintsByEmpId/:empId
const getComplaintsByEmpId = asyncHandler(async (req, res) => {
  const empId = toId(req.params.empId, 'empId');
  const complaints = await complaintsService.getByEmpId(empId);
  res.json({ empId, count: complaints.length, complaints });
});

// GET /getComplaintById/:id
const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await complaintsService.getById(toId(req.params.id));
  res.json(complaint);
});

// POST /addComplaint
const addComplaint = asyncHandler(async (req, res) => {
  const complaint = await complaintsService.addComplaint(req.body || {});
  res.status(201).json({ message: 'התלונה נוספה בהצלחה', complaint });
});

// PUT /updateComplaint/:id  -> שיוך לעובד / תגובה / סגירה (+ מייל למתלונן)
const updateComplaint = asyncHandler(async (req, res) => {
  const { complaint, mail } = await complaintsService.updateComplaint(
    toId(req.params.id),
    req.body || {}
  );
  res.json({ message: 'התלונה עודכנה בהצלחה', complaint, mail });
});

module.exports = {
  getAllComplaints,
  getComplaintsByUserId,
  getComplaintsByEmpId,
  getComplaintById,
  addComplaint,
  updateComplaint,
};
