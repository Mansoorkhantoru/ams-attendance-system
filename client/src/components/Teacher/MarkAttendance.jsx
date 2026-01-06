import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Radio,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Save, CalendarToday, Refresh } from '@mui/icons-material';
import moment from 'moment';
import axios from 'axios';
import toast from 'react-hot-toast';

const MarkAttendance = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState(moment().format('YYYY-MM-DD'));
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [attendanceData, setAttendanceData] = useState({});
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [existingAttendance, setExistingAttendance] = useState([]);

  const classes = [...new Set(students.map(s => s.class))].sort();
  const sections = [...new Set(students.filter(s => s.class === selectedClass).map(s => s.section))].sort();

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) {
      fetchExistingAttendance();
    }
  }, [selectedClass, selectedSection, attendanceDate]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/students');
      setStudents(response.data);
    } catch (error) {
      toast.error('Failed to fetch students');
    } finally {
      setLoading(false);
    }
  };

  const fetchExistingAttendance = async () => {
    try {
      const response = await axios.get(`/api/attendance/date/${attendanceDate}`, {
        params: { class: selectedClass, section: selectedSection }
      });
      
      setExistingAttendance(response.data);
      
      // Initialize attendance data with existing values
      const initialData = {};
      response.data.forEach(record => {
        initialData[record.student._id] = record.status;
      });
      setAttendanceData(initialData);
    } catch (error) {
      console.error('Error fetching existing attendance:', error);
    }
  };

  const handleClassChange = (e) => {
    setSelectedClass(e.target.value);
    setSelectedSection('');
    setAttendanceData({});
  };

  const handleSectionChange = (e) => {
    setSelectedSection(e.target.value);
    setAttendanceData({});
  };

  const handleStatusChange = (studentId, status) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleMarkAll = (status) => {
    const newData = {};
    filteredStudents.forEach(student => {
      newData[student._id] = status;
    });
    setAttendanceData(newData);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      
      const attendanceRecords = filteredStudents.map(student => ({
        studentId: student._id,
        status: attendanceData[student._id] || 'absent',
        date: attendanceDate,
        class: selectedClass,
        section: selectedSection
      }));

      await axios.post('/api/attendance/bulk', {
        date: attendanceDate,
        class: selectedClass,
        section: selectedSection,
        attendanceData: attendanceRecords
      });

      toast.success('Attendance marked successfully!');
      setShowConfirmDialog(false);
      fetchExistingAttendance();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(
    student => student.class === selectedClass && student.section === selectedSection
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'present': return '#4caf50';
      case 'absent': return '#f44336';
      case 'late': return '#ff9800';
      case 'half-day': return '#2196f3';
      default: return '#757575';
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>
        Mark Attendance
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          label="Attendance Date"
          type="date"
          value={attendanceDate}
          onChange={(e) => setAttendanceDate(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ minWidth: 200 }}
        />
        
        <TextField
          select
          label="Select Class"
          value={selectedClass}
          onChange={handleClassChange}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">Select Class</MenuItem>
          {classes.map(cls => (
            <MenuItem key={cls} value={cls}>Class {cls}</MenuItem>
          ))}
        </TextField>
        
        <TextField
          select
          label="Select Section"
          value={selectedSection}
          onChange={handleSectionChange}
          disabled={!selectedClass}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">Select Section</MenuItem>
          {sections.map(section => (
            <MenuItem key={section} value={section}>Section {section}</MenuItem>
          ))}
        </TextField>
        
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={fetchStudents}
        >
          Refresh
        </Button>
      </Box>

      {existingAttendance.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Attendance already marked for this date. You can update it below.
        </Alert>
      )}

      {selectedClass && selectedSection && (
        <>
          <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              onClick={() => handleMarkAll('present')}
              sx={{ bgcolor: '#4caf50' }}
            >
              Mark All Present
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={() => handleMarkAll('absent')}
              sx={{ bgcolor: '#f44336' }}
            >
              Mark All Absent
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={() => handleMarkAll('late')}
              sx={{ bgcolor: '#ff9800' }}
            >
              Mark All Late
            </Button>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Roll No</TableCell>
                  <TableCell>Student Name</TableCell>
                  <TableCell>Present</TableCell>
                  <TableCell>Absent</TableCell>
                  <TableCell>Late</TableCell>
                  <TableCell>Half Day</TableCell>
                  <TableCell>Current Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredStudents.map((student) => {
                  const currentStatus = attendanceData[student._id] || 'not marked';
                  const existingRecord = existingAttendance.find(a => a.student._id === student._id);
                  
                  return (
                    <TableRow key={student._id} hover>
                      <TableCell>{student.rollNumber}</TableCell>
                      <TableCell>
                        <Typography fontWeight="medium">{student.name}</Typography>
                        <Typography variant="body2" color="textSecondary">
                          Class {student.class} - Section {student.section}
                        </Typography>
                      </TableCell>
                      
                      {['present', 'absent', 'late', 'half-day'].map((status) => (
                        <TableCell key={status} align="center">
                          <Radio
                            checked={attendanceData[student._id] === status}
                            onChange={() => handleStatusChange(student._id, status)}
                            value={status}
                            name={`attendance-${student._id}`}
                          />
                        </TableCell>
                      ))}
                      
                      <TableCell>
                        <Box
                          sx={{
                            display: 'inline-block',
                            px: 1,
                            py: 0.5,
                            borderRadius: 1,
                            bgcolor: getStatusColor(currentStatus) + '20',
                            color: getStatusColor(currentStatus),
                            fontWeight: 'medium',
                          }}
                        >
                          {currentStatus.toUpperCase()}
                        </Box>
                        {existingRecord && (
                          <Typography variant="caption" display="block" color="textSecondary">
                            Marked at {moment(existingRecord.createdAt).format('hh:mm A')}
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              size="large"
              startIcon={loading ? <CircularProgress size={20} /> : <Save />}
              onClick={() => setShowConfirmDialog(true)}
              disabled={loading || filteredStudents.length === 0}
            >
              Save Attendance
            </Button>
          </Box>
        </>
      )}

      {!selectedClass && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CalendarToday sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography color="textSecondary">
            Please select a class and section to mark attendance
          </Typography>
        </Box>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onClose={() => setShowConfirmDialog(false)}>
        <DialogTitle>Confirm Attendance</DialogTitle>
        <DialogContent>
          <Typography>
            You are about to mark attendance for {filteredStudents.length} students in Class {selectedClass} - Section {selectedSection}.
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Date: {moment(attendanceDate).format('DD/MM/YYYY')}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowConfirmDialog(false)}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default MarkAttendance;