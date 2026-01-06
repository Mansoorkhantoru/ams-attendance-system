const express = require('express');
const router = express.Router();
const { 
  registerTeacher, 
  loginTeacher, 
  getTeacherProfile 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerTeacher);
router.post('/login', loginTeacher);
router.get('/profile', protect, getTeacherProfile);

module.exports = router;