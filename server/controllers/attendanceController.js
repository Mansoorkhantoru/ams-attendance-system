const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const moment = require('moment');

// @desc    Mark attendance for a student
// @route   POST /api/attendance
// @access  Private
const markAttendance = async (req, res) => {
  try {
    const { studentId, date, status, remarks, class: className, section } = req.body;

    // Check if attendance already marked for this student on this date
    const existingAttendance = await Attendance.findOne({
      student: studentId,
      date: moment(date).startOf('day')
    });

    if (existingAttendance) {
      return res.status(400).json({ 
        message: 'Attendance already marked for this student on this date' 
      });
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const attendance = await Attendance.create({
      student: studentId,
      date: moment(date).startOf('day'),
      status,
      remarks,
      markedBy: req.user._id,
      class: className || student.class,
      section: section || student.section
    });

    res.status(201).json(attendance);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Mark bulk attendance
// @route   POST /api/attendance/bulk
// @access  Private
const markBulkAttendance = async (req, res) => {
  try {
    const { date, class: className, section, attendanceData } = req.body;

    const attendanceRecords = attendanceData.map(item => ({
      student: item.studentId,
      date: moment(date).startOf('day'),
      status: item.status,
      remarks: item.remarks,
      markedBy: req.user._id,
      class: className,
      section
    }));

    // Remove existing attendance for this date and class
    await Attendance.deleteMany({
      date: moment(date).startOf('day'),
      class: className,
      section
    });

    const result = await Attendance.insertMany(attendanceRecords);
    res.status(201).json({ 
      message: 'Attendance marked successfully',
      count: result.length 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get attendance for a specific date
// @route   GET /api/attendance/date/:date
// @access  Private
const getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.params;
    const { class: className, section } = req.query;

    const query = {
      date: moment(date).startOf('day')
    };

    if (className) query.class = className;
    if (section) query.section = section;

    const attendance = await Attendance.find(query)
      .populate('student', 'name rollNumber')
      .populate('markedBy', 'name')
      .sort({ 'student.rollNumber': 1 });

    res.json(attendance);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get student's attendance history
// @route   GET /api/attendance/student/:studentId
// @access  Private
const getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { startDate, endDate } = req.query;

    const query = { student: studentId };
    
    if (startDate && endDate) {
      query.date = {
        $gte: moment(startDate).startOf('day'),
        $lte: moment(endDate).endOf('day')
      };
    }

    const attendance = await Attendance.find(query)
      .populate('markedBy', 'name')
      .sort({ date: -1 });

    res.json(attendance);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get attendance report for a period
// @route   GET /api/attendance/report
// @access  Private
const getAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, class: className, section } = req.query;

    const query = {
      date: {
        $gte: moment(startDate).startOf('day'),
        $lte: moment(endDate).endOf('day')
      }
    };

    if (className) query.class = className;
    if (section) query.section = section;

    const attendance = await Attendance.find(query)
      .populate('student', 'name rollNumber')
      .populate('markedBy', 'name');

    // Group by student and calculate statistics
    const report = {};
    attendance.forEach(record => {
      const studentId = record.student._id.toString();
      if (!report[studentId]) {
        report[studentId] = {
          student: record.student,
          totalDays: 0,
          present: 0,
          absent: 0,
          late: 0,
          halfDay: 0,
          attendance: []
        };
      }

      report[studentId].totalDays++;
      report[studentId][record.status]++;
      report[studentId].attendance.push({
        date: record.date,
        status: record.status,
        remarks: record.remarks
      });
    });

    // Calculate percentages
    Object.values(report).forEach(studentReport => {
      studentReport.attendancePercentage = 
        ((studentReport.present + studentReport.late * 0.5 + studentReport.halfDay * 0.5) / 
         studentReport.totalDays) * 100;
    });

    res.json(Object.values(report));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update attendance
// @route   PUT /api/attendance/:id
// @access  Private
const updateAttendance = async (req, res) => {
  try {
    const { status, remarks } = req.body;

    const attendance = await Attendance.findById(req.params.id);
    
    if (attendance) {
      attendance.status = status || attendance.status;
      attendance.remarks = remarks || attendance.remarks;

      const updatedAttendance = await attendance.save();
      res.json(updatedAttendance);
    } else {
      res.status(404).json({ message: 'Attendance record not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  markAttendance,
  markBulkAttendance,
  getAttendanceByDate,
  getStudentAttendance,
  getAttendanceReport,
  updateAttendance,
};