import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
  Chip,
  Grid,
  Card,
  CardContent,
} from '@mui/material';
import { 
  Search,
  Download,
  CalendarToday,
  CheckCircle,
  Cancel,
  Schedule,
} from '@mui/icons-material';
import moment from 'moment';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const AttendanceReport = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState(moment().startOf('month'));
  const [endDate, setEndDate] = useState(moment().endOf('month'));
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [students, setStudents] = useState([]);

  const classes = [...new Set(students.map(s => s.class))].sort();
  const sections = [...new Set(students.filter(s => s.class === selectedClass).map(s => s.section))].sort();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await axios.get('/api/students');
      setStudents(response.data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const generateReport = async () => {
    if (!selectedClass || !selectedSection) {
      alert('Please select class and section');
      return;
    }

    try {
      setLoading(true);
      const params = {
        startDate: startDate.format('YYYY-MM-DD'),
        endDate: endDate.format('YYYY-MM-DD'),
        class: selectedClass,
        section: selectedSection,
      };

      const response = await axios.get('/api/attendance/report', { params });
      setReports(response.data);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Student Name', 'Roll Number', 'Total Days', 'Present', 'Absent', 'Late', 'Half Day', 'Attendance %'],
      ...reports.map(report => [
        report.student.name,
        report.student.rollNumber,
        report.totalDays,
        report.present,
        report.absent,
        report.late,
        report.halfDay,
        `${report.attendancePercentage.toFixed(1)}%`
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${moment().format('YYYY-MM-DD')}.csv`;
    a.click();
  };

  const calculateOverallStats = () => {
    if (reports.length === 0) return null;

    const totalStudents = reports.length;
    const totalDays = reports.reduce((sum, report) => sum + report.totalDays, 0) / totalStudents;
    const totalPresent = reports.reduce((sum, report) => sum + report.present, 0);
    const totalAbsent = reports.reduce((sum, report) => sum + report.absent, 0);
    const totalLate = reports.reduce((sum, report) => sum + report.late, 0);
    const avgAttendance = reports.reduce((sum, report) => sum + report.attendancePercentage, 0) / totalStudents;

    return {
      totalStudents,
      totalDays: Math.round(totalDays),
      totalPresent,
      totalAbsent,
      totalLate,
      avgAttendance: avgAttendance.toFixed(1)
    };
  };

  const overallStats = calculateOverallStats();

  const chartData = overallStats ? [
    { name: 'Present', value: overallStats.totalPresent },
    { name: 'Absent', value: overallStats.totalAbsent },
    { name: 'Late', value: overallStats.totalLate },
  ] : [];

  const COLORS = ['#4caf50', '#f44336', '#ff9800'];

  return (
    <LocalizationProvider dateAdapter={AdapterMoment}>
      <Box>
        <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
          <Typography variant="h5" gutterBottom>
            Attendance Reports
          </Typography>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={3}>
              <DatePicker
                label="Start Date"
                value={startDate}
                onChange={setStartDate}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </Grid>
            
            <Grid item xs={12} md={3}>
              <DatePicker
                label="End Date"
                value={endDate}
                onChange={setEndDate}
                renderInput={(params) => <TextField {...params} fullWidth />}
              />
            </Grid>
            
            <Grid item xs={12} md={3}>
              <TextField
                select
                fullWidth
                label="Class"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedSection('');
                }}
              >
                <MenuItem value="">Select Class</MenuItem>
                {classes.map(cls => (
                  <MenuItem key={cls} value={cls}>Class {cls}</MenuItem>
                ))}
              </TextField>
            </Grid>
            
            <Grid item xs={12} md={3}>
              <TextField
                select
                fullWidth
                label="Section"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                <MenuItem value="">Select Section</MenuItem>
                {sections.map(section => (
                  <MenuItem key={section} value={section}>Section {section}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              onClick={generateReport}
              disabled={loading || !selectedClass || !selectedSection}
            >
              Generate Report
            </Button>
            
            {reports.length > 0 && (
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={handleExport}
              >
                Export to CSV
              </Button>
            )}
          </Box>
        </Paper>

        {loading && <LinearProgress />}

        {overallStats && (
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Overall Statistics
            </Typography>
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={reports.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="student.rollNumber" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="present" fill="#4caf50" name="Present" />
                    <Bar dataKey="absent" fill="#f44336" name="Absent" />
                    <Bar dataKey="late" fill="#ff9800" name="Late" />
                  </BarChart>
                </ResponsiveContainer>
              </Grid>
              
              <Grid item xs={12} md={4}>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Grid>
              
              <Grid item xs={12}>
                <Grid container spacing={2}>
                  <Grid item xs={6} sm={3}>
                    <Card>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <People sx={{ color: '#1976d2' }} />
                          <Typography variant="h6">{overallStats.totalStudents}</Typography>
                        </Box>
                        <Typography variant="body2" color="textSecondary">
                          Total Students
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  
                  <Grid item xs={6} sm={3}>
                    <Card>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CheckCircle sx={{ color: '#4caf50' }} />
                          <Typography variant="h6">{overallStats.totalPresent}</Typography>
                        </Box>
                        <Typography variant="body2" color="textSecondary">
                          Total Present
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  
                  <Grid item xs={6} sm={3}>
                    <Card>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Cancel sx={{ color: '#f44336' }} />
                          <Typography variant="h6">{overallStats.totalAbsent}</Typography>
                        </Box>
                        <Typography variant="body2" color="textSecondary">
                          Total Absent
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  
                  <Grid item xs={6} sm={3}>
                    <Card>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Schedule sx={{ color: '#ff9800' }} />
                          <Typography variant="h6">{overallStats.avgAttendance}%</Typography>
                        </Box>
                        <Typography variant="body2" color="textSecondary">
                          Average Attendance
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </Paper>
        )}

        {reports.length > 0 && (
          <Paper elevation={3}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell align="center">Roll No</TableCell>
                    <TableCell align="center">Total Days</TableCell>
                    <TableCell align="center">Present</TableCell>
                    <TableCell align="center">Absent</TableCell>
                    <TableCell align="center">Late</TableCell>
                    <TableCell align="center">Half Day</TableCell>
                    <TableCell align="center">Attendance %</TableCell>
                    <TableCell align="center">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.student._id} hover>
                      <TableCell>
                        <Typography fontWeight="medium">{report.student.name}</Typography>
                        <Typography variant="body2" color="textSecondary">
                          Class {selectedClass} - Section {selectedSection}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">{report.student.rollNumber}</TableCell>
                      <TableCell align="center">{report.totalDays}</TableCell>
                      <TableCell align="center">
                        <Chip
                          label={report.present}
                          size="small"
                          sx={{ bgcolor: '#4caf50', color: 'white' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={report.absent}
                          size="small"
                          sx={{ bgcolor: '#f44336', color: 'white' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={report.late}
                          size="small"
                          sx={{ bgcolor: '#ff9800', color: 'white' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={report.halfDay}
                          size="small"
                          sx={{ bgcolor: '#2196f3', color: 'white' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Typography
                          variant="h6"
                          color={
                            report.attendancePercentage >= 75 ? 'success.main' :
                            report.attendancePercentage >= 50 ? 'warning.main' : 'error.main'
                          }
                        >
                          {report.attendancePercentage.toFixed(1)}%
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={
                            report.attendancePercentage >= 75 ? 'Good' :
                            report.attendancePercentage >= 50 ? 'Average' : 'Poor'
                          }
                          color={
                            report.attendancePercentage >= 75 ? 'success' :
                            report.attendancePercentage >= 50 ? 'warning' : 'error'
                          }
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {!loading && reports.length === 0 && selectedClass && selectedSection && (
          <Paper elevation={3} sx={{ p: 8, textAlign: 'center' }}>
            <CalendarToday sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="textSecondary" gutterBottom>
              No Attendance Data Found
            </Typography>
            <Typography color="textSecondary">
              Generate a report for the selected period to view attendance details
            </Typography>
          </Paper>
        )}
      </Box>
    </LocalizationProvider>
  );
};

export default AttendanceReport;