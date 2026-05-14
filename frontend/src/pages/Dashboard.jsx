import React, { useEffect, useState } from 'react';
import { Card, CardContent, Typography, Grid, Box, TextField, MenuItem, Button, CircularProgress, Chip } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const Dashboard = ({ user }) => {
  const [data, setData] = useState([]);
  const [filters, setFilters] = useState({ status: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.email) return;

      try {
        setLoading(true);
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/performance-service/team-stats`, {
          params: { manager: user.email },
        });

        const stats = response.data.stats || [];
        // Transform the data for the chart and cards
        const transformedData = stats.map(employee => ({
          id: employee.id,
          name: employee.name,
          email: employee.email,
          rating: employee.avg_rating,
          status: employee.avg_rating >= 4.5 ? 'Promotion Ready' :
            employee.avg_rating < 2.5 ? 'At Risk' : 'Stable'
        }));

        setData(transformedData);
      } catch (error) {
        console.error('Error fetching data:', error);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleViewProfile = (employeeId) => {
    // Logic to view detailed profile
    console.log(`Viewing profile for employee ${employeeId}`);
  };

  const handleViewFeedback = (employeeId) => {
    // Logic to view feedback history
    console.log(`Viewing feedback for employee ${employeeId}`);
  };

  const handleAssignTraining = (employeeId) => {
    // Logic to assign training
    console.log(`Assigning training for employee ${employeeId}`);
  };

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="h5" gutterBottom sx={{ color: '#056DAE' }}>
        Performance Analytics
      </Typography>

      <Box sx={{ mb: 3 }}>
        <TextField
          label="Status"
          name="status"
          value={filters.status}
          onChange={handleFilterChange}
          select
          sx={{ minWidth: 200, backgroundColor: '#f9f9f9', borderRadius: 1 }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="Promotion Ready">Promotion Ready</MenuItem>
          <MenuItem value="At Risk">At Risk</MenuItem>
        </TextField>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {data
            .filter(emp => !filters.status || emp.status === filters.status)
            .map((employee, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <CardContent>
                    <Typography variant="h6" color="primary">{employee.name}</Typography>
                    <Typography variant="body2" color="textSecondary" gutterBottom>{employee.email}</Typography>
                    <Box sx={{ mt: 2, mb: 1 }}>
                      <Typography variant="body2">Avg Rating: <strong>{employee.rating.toFixed(1)}</strong></Typography>
                      <Chip
                        label={employee.status}
                        size="small"
                        color={employee.status === 'Promotion Ready' ? 'success' : employee.status === 'At Risk' ? 'error' : 'default'}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                  </CardContent>

                </Card>
              </Grid>
            ))}
        </Grid>
      )}

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="rating" fill="#056DAE" />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
};

export default Dashboard;