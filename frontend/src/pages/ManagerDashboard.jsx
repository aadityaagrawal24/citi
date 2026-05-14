import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Rating,
  Chip,
  Alert,
  CircularProgress,
  Grid,
  Tabs,
  Tab,
  Divider,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import Dashboard from './Dashboard';

const ManagerDashboard = ({ user, onLogout, onSwitchToHome, onSwitchToProjects, onSwitchToAnalytics }) => {
  const [employees, setEmployees] = useState([]);
  const [pendingSkills, setPendingSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 0,
    feedback: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEmployees = useMemo(() => {
    if (!searchQuery.trim()) return employees;
    const query = searchQuery.toLowerCase();
    return employees.filter(employee =>
      employee.full_name.toLowerCase().includes(query) ||
      employee.email.toLowerCase().includes(query) ||
      employee.designation.toLowerCase().includes(query)
    );
  }, [employees, searchQuery]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  useEffect(() => {
    if (user?.email) {
      fetchEmployees();
      fetchPendingSkills();
    }
  }, [user]);

  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/employees?manager=${encodeURIComponent(user.email)}`);
      const data = await response.json();

      if (response.ok) {
        setEmployees(data.employees || []);
      } else {
        setError(data.error || 'Failed to load employees');
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`);
    }
  };

  const fetchPendingSkills = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/pending-skills?manager=${encodeURIComponent(user.email)}`);
      const data = await response.json();

      if (response.ok) {
        setPendingSkills(data.pending_skills || []);
      } else {
        setError(data.error || 'Failed to load pending skills');
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFeedback = (employee) => {
    setSelectedEmployee(employee);
    setFeedbackForm({ rating: 0, feedback: '' });
    setFeedbackDialogOpen(true);
  };

  const handleVerifySkill = async (skillId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/verify-skill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          skill_id: skillId,
          verifier_email: user.email
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage('Skill verified successfully!');
        fetchPendingSkills(); // Refresh the pending skills list
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        alert(data.error || 'Failed to verify skill');
      }
    } catch (err) {
      alert(`Connection error: ${err.message}`);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackForm.rating || !feedbackForm.feedback.trim()) {
      alert('Please provide both rating and feedback');
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/add-feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id: selectedEmployee?.id,
          reviewer_email: user.email,
          rating: feedbackForm.rating,
          feedback: feedbackForm.feedback.trim()
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(`Feedback added successfully for ${selectedEmployee?.full_name}`);
        setFeedbackDialogOpen(false);
        fetchEmployees();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        alert(data.error || 'Failed to add feedback');
      }
    } catch (err) {
      alert(`Connection error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <Container maxWidth={false}>
        <Box sx={{ mt: 8, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom>
            Access Denied
          </Typography>
          <Typography variant="body1">
            Please login first to access this page.
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Box>
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" gutterBottom sx={{ color: '#056DAE', fontWeight: 600 }}>
            Management Dashboard
          </Typography>
        </Box>


        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {successMessage}
          </Alert>
        )}

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="manager dashboard tabs">
            <Tab label="Team Overview" id="tab-0" />
            <Tab label="Performance Analytics" id="tab-1" />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <Box>
            <Typography variant="h5" gutterBottom sx={{ color: '#056DAE' }}>
              Your Team Members
            </Typography>

            <TextField
              fullWidth
              variant="outlined"
              placeholder="Search team members by name, email, or designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ mb: 3, backgroundColor: '#f9f9f9', borderRadius: 1 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : filteredEmployees.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body1" color="textSecondary">
              {searchQuery ? 'No team members match your search.' : 'No team members found.'}
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {filteredEmployees.map((employee) => (
              <Grid item xs={12} sm={6} md={4} key={employee.id}>
                <Card sx={{ boxShadow: 3, '&:hover': { boxShadow: 6 } }}>
                  <CardContent>
                    <Typography variant="h6" component="div" gutterBottom sx={{ color: '#056DAE' }}>
                      {employee.full_name}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                      {employee.designation}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      {employee.email}
                    </Typography>
                    <Button
                      variant="contained"
                      fullWidth
                      sx={{ backgroundColor: '#056DAE', '&:hover': { backgroundColor: '#003B70' } }}
                      onClick={() => handleAddFeedback(employee)}
                    >
                      Add Feedback
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
          Pending Skill Verifications
        </Typography>

        {pendingSkills.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body1" color="textSecondary">
              No pending skill verifications.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {pendingSkills.map((skill) => (
              <Grid item xs={12} sm={6} md={4} key={skill.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" component="div" gutterBottom>
                      {skill.skill_name}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                      {skill.category}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Employee: {skill.employee_name}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Proficiency: {skill.proficiency_level}/5
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      Experience: {skill.years_of_experience} years
                    </Typography>
                    <Button
                      variant="contained"
                      color="success"
                      fullWidth
                      onClick={() => handleVerifySkill(skill.id)}
                    >
                      Verify Skill
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
        )}

        {tabValue === 1 && (
          <Box>
            <Dashboard user={user} />
          </Box>
        )}
      </Box>

      {/* Feedback Dialog */}
      <Dialog open={feedbackDialogOpen} onClose={() => setFeedbackDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Add Feedback for {selectedEmployee?.full_name}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography component="legend" sx={{ mb: 1 }}>
              Rating (1-5 stars)
            </Typography>
            <Rating
              name="rating"
              value={feedbackForm.rating}
              onChange={(event, newValue) => {
                setFeedbackForm(prev => ({ ...prev, rating: newValue }));
              }}
              size="large"
              sx={{ mb: 2 }}
            />
            <TextField
              autoFocus
              margin="dense"
              label="Feedback"
              fullWidth
              multiline
              rows={4}
              value={feedbackForm.feedback}
              onChange={(e) => setFeedbackForm(prev => ({ ...prev, feedback: e.target.value }))}
              placeholder="Provide detailed feedback about the employee's performance..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFeedbackDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitFeedback}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? <CircularProgress size={20} /> : 'Submit Feedback'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManagerDashboard;