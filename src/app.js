const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// לוג פשוט של כל בקשה
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString('he-IL')}  ${req.method} ${req.originalUrl}`);
  next();
});

// דף בית: רשימת נקודות הקצה
app.get('/', (req, res) => {
  res.json({
    name: 'Bus Complaints API',
    description: 'שרת לאתר תלונות על התחבורה הציבורית',
    endpoints: {
      users: [
        'GET  /getAllUsers',
        'GET  /getUserById/:id',
        'POST /addUser',
        'POST /login',
        'PUT  /updateUser/:id',
      ],
      complaints: [
        'GET  /getAllComplaints?from=YYYY-MM-DD&to=YYYY-MM-DD',
        'GET  /getComplaintsByUserId/:userId?completed=true',
        'GET  /getComplaintsByEmpId/:empId',
        'GET  /getComplaintById/:id',
        'POST /addComplaint',
        'PUT  /updateComplaint/:id',
      ],
      manager: ['GET /get5WorstBuses', 'GET /getBestBuses', 'GET /getAllEmps'],
      mail: ['POST /sendEmail', 'POST /sendHTMLEmail'],
    },
  });
});

app.use('/', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
