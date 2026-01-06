import React, { useState, useEffect } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Divider,
  LinearProgress,
} from '@mui/material';
import {
  People,
  CalendarToday,
  CheckCircle,
  Cancel,
  Refresh,
} from '@mui/icons-material';
import axios from 'axios';
import moment from 'moment';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayPresent: 0,
    todayAbsent: 0,
    todayAttendance: 0,
  });
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch total students
      const studentsRes = await axios.get('/api/students');
      const totalStudents = studentsRes.data.length;
      
      // Fetch today's attendance
      const today = moment().format('YYYY-MM-DD');
      const attendanceRes = await axios.get(`/api/attendance/date/${today}`);
      const todayAttendance = attendanceRes.data;
      
      const present = todayAttendance.filter(a => a.status === 'present').length;
      const absent = todayAttendance.filter(a => a.status === 'absent').length;
      const attendancePercentage = totalStudents > 0 ? (present / totalStudents) * 100 : 0;
      
      setStats({
        totalStudents,
        todayPresent: present,
        todayAbsent: absent,
        todayAttendance: attendancePercentage,
      });
      
      // Get recent attendance
      setRecentAttendance(todayAttendance.slice(0, 5));
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography color="textSecondary" gutterBottom variant="h6">
              {title}
            </Typography>
            <Typography variant="h4">{value}</Typography>
            {subtitle && (
              <Typography variant="body2" color="textSecondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          <Box sx={{ color }}>
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const chartData = [
    { name: 'Present', count: stats.todayPresent },
    { name: 'Absent', count: stats.todayAbsent },
    { name: 'Total', count: stats.totalStudents },
  ];

  if (loading) {
    return <LinearProgress />;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Dashboard</Typography>
        <IconButton onClick={fetchDashboardData}>
          <Refresh />
        </IconButton>
      </Box>
      
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Students"
            value={stats.totalStudents}
            icon={<People sx={{ fontSize: 40 }} />}
            color="#1976d2"
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Present Today"
            value={stats.todayPresent}
            icon={<CheckCircle sx={{ fontSize: 40 }} />}
            color="#4caf50"
            subtitle={`${stats.todayAttendance.toFixed(1)}% attendance`}
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Absent Today"
            value={stats.todayAbsent}
            icon={<Cancel sx={{ fontSize: 40 }} />}
            color="#f44336"
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Date"
            value={moment().format('DD/MM/YYYY')}
            icon={<CalendarToday sx={{ fontSize: 40 }} />}
            color="#ff9800"
          />
        </Grid>
        
        <Grid item xs={12} md={8}>
          <Card>
            <CardHeader title="Today's Attendance Overview" />
            <Divider />
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card>
            <CardHeader title="Recent Attendance" />
            <Divider />
            <CardContent>
              {recentAttendance.length > 0 ? (
                recentAttendance.map((record) => (
                  <Box key={record._id} sx={{ mb: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                    <Typography variant="body1" fontWeight="bold">
                      {record.student?.name}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                      <Typography
                        variant="body2"
                        className={`attendance-${record.status}`}
                      >
                        {record.status.toUpperCase()}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {moment(record.date).format('hh:mm A')}
                      </Typography>
                    </Box>
                  </Box>
                ))
              ) : (
                <Typography color="textSecondary" align="center">
                  No attendance marked today
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;