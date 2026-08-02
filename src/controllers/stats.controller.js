const statsService = require('../services/stats.service');
const { asyncHandler } = require('../utils/helpers');

// GET /get5WorstBuses  -> 5 הקווים עם מספר התלונות הרב ביותר
const get5WorstBuses = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 5;
  const buses = await statsService.get5WorstBuses(limit);
  res.json({ count: buses.length, buses });
});

// GET /getBestBuses  -> קווים שאין עליהם תלונות כלל
const getBestBuses = asyncHandler(async (req, res) => {
  const buses = await statsService.getBestBuses();
  res.json({ count: buses.length, buses });
});

// GET /getAllEmps  -> עובדים ממוינים לפי מספר התלונות שטופלו
const getAllEmps = asyncHandler(async (req, res) => {
  const employees = await statsService.getAllEmps();
  res.json({ count: employees.length, employees });
});

module.exports = { get5WorstBuses, getBestBuses, getAllEmps };
