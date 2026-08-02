const complaintsRepo = require('../repositories/complaints.repo');
const usersService = require('./users.service');

/** 5 הקווים הבעייתיים ביותר */
async function get5WorstBuses(limit = 5) {
  return complaintsRepo.findWorstBuses(limit);
}

/** הקווים שאין עליהם תלונות כלל */
async function getBestBuses() {
  return complaintsRepo.findBusesWithoutComplaints();
}

/** רשימת העובדים ממוינת לפי מספר התלונות שטופלו */
async function getAllEmps() {
  return usersService.getEmployeesStats();
}

module.exports = { get5WorstBuses, getBestBuses, getAllEmps };
