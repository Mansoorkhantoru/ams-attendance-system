const Student = require('../models/Student');

// @desc    Add a new student
// @route   POST /api/students
// @access  Private
const addStudent = async (req, res) => {
  try {
    const { name, rollNumber, class: className, section, email, parentContact, address, dateOfBirth, gender } = req.body;

    // Check if student with roll number already exists
    const studentExists = await Student.findOne({ rollNumber });
    if (studentExists) {
      return res.status(400).json({ message: 'Student with this roll number already exists' });
    }

    const student = await Student.create({
      name,
      rollNumber,
      class: className,
      section,
      email,
      parentContact,
      address,
      dateOfBirth,
      gender,
      createdBy: req.user._id
    });

    res.status(201).json(student);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private
const getStudents = async (req, res) => {
  try {
    const { class: className, section } = req.query;
    
    let filter = {};
    if (className) filter.class = className;
    if (section) filter.section = section;

    const students = await Student.find(filter).sort({ rollNumber: 1 });
    res.json(students);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
const getStudentById = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    
    if (student) {
      res.json(student);
    } else {
      res.status(404).json({ message: 'Student not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private
const updateStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    
    if (student) {
      student.name = req.body.name || student.name;
      student.rollNumber = req.body.rollNumber || student.rollNumber;
      student.class = req.body.class || student.class;
      student.section = req.body.section || student.section;
      student.email = req.body.email || student.email;
      student.parentContact = req.body.parentContact || student.parentContact;
      student.address = req.body.address || student.address;
      student.dateOfBirth = req.body.dateOfBirth || student.dateOfBirth;
      student.gender = req.body.gender || student.gender;

      const updatedStudent = await student.save();
      res.json(updatedStudent);
    } else {
      res.status(404).json({ message: 'Student not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private
const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    
    if (student) {
      await student.deleteOne();
      res.json({ message: 'Student removed' });
    } else {
      res.status(404).json({ message: 'Student not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  addStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};