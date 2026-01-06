const express = require('express');
const router = express.Router();
const { 
  markAttendance, 
  markBulkAttendance, 
  getAttendanceByDate, 
  getStudentAttendance, 
  getAttendanceReport,
  updateAttendance 
} = require('../controllers/attendanceController');
const { protect, isTeacher } = require('../middleware/authMiddleware');

router.use(protect);
router.use(isTeacher);

router.route('/')
  .post(markAttendance);

router.route('/bulk')
  .post(markBulkAttendance);

router.route('/date/:date')
  .get(getAttendanceByDate);

router.route('/student/:studentId')
  .get(getStudentAttendance);

router.route('/report')
  .get(getAttendanceReport);

router.route('/:id')
  .put(updateAttendance);

module.exports = router;