import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  LinearProgress,
  Alert,
  useTheme,
} from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import axios from 'axios';

const SkillsAnalytics = ({ user, onLogout, onSwitchToHome, onSwitchToManager, onSwitchToSkills, onSwitchToProjects }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const theme = useTheme();

  useEffect(() => {
    fetchAnalytics();
  }, [user]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/performance-service/skills-analytics?manager=${user.email}`);
      setData(response.data.analytics);
    } catch (err) {
      setError('Failed to load skills analytics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#056DAE', '#003B70', '#00A4E4', '#7FB1E3', '#004C97', '#A0C7E4'];

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Box>

      <Box sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ color: '#056DAE', fontWeight: 600 }}>
          Skills Distribution Analytics
        </Typography>
        <Typography variant="subtitle1" color="textSecondary" sx={{ mb: 4 }}>
          {user.role === 'hr' || user.role === 'admin' ? 'Global Organization View' : 'My Team Hierarchy View'}
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Grid container spacing={4}>
          {/* Skill Distribution List with Progress Bars */}
          <Grid item xs={12} md={7}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
              <Typography variant="h6" gutterBottom>Skill Penetration (%)</Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Percentage of employees in scope who possess each skill.
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {data?.skill_distribution.map((skill, index) => (
                  <Box key={index}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body1" fontWeight="500">
                        {skill.name} <Typography component="span" variant="caption" color="textSecondary">({skill.category})</Typography>
                      </Typography>
                      <Typography variant="body2" fontWeight="600" color="#056DAE">
                        {skill.percentage}% ({skill.count} emp)
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={skill.percentage} 
                      sx={{ 
                        height: 10, 
                        borderRadius: 5,
                        backgroundColor: '#eee',
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: skill.percentage > 70 ? '#4caf50' : skill.percentage > 40 ? '#056DAE' : '#ffa726'
                        }
                      }} 
                    />
                  </Box>
                ))}
              </Box>
            </Paper>
          </Grid>

          {/* Pie Chart for Category Distribution */}
          <Grid item xs={12} md={5}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3, height: '100%' }}>
              <Typography variant="h6" gutterBottom>Skill Categories Breakdown</Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Distribution of expertise across major domains.
              </Typography>
              
              <Box sx={{ height: 400, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.category_distribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {data?.category_distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </Box>

              <Box sx={{ mt: 4 }}>
                <Typography variant="subtitle2" gutterBottom>Organization Insight</Typography>
                <Card sx={{ bgcolor: '#f0f7ff', borderLeft: '4px solid #056DAE' }}>
                  <CardContent>
                    <Typography variant="body2">
                      Total Employees in Scope: <strong>{data?.total_employees}</strong>
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      Most Common Skill: <strong>{data?.skill_distribution[0]?.name || 'N/A'}</strong>
                    </Typography>
                  </CardContent>
                </Card>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default SkillsAnalytics;
