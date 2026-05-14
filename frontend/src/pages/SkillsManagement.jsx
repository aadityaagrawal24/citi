import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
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
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const SkillsManagement = ({ user, onLogout, onSwitchToHome, onSwitchToManager, onSwitchToSkills, onSwitchToProjects, onSwitchToAnalytics }) => {
  const [skills, setSkills] = useState([]);
  const [employeeSkills, setEmployeeSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [proficiencyLevel, setProficiencyLevel] = useState(0);
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchSkills();
    fetchEmployeeSkills();
  }, [user]);

  const fetchSkills = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/skills`);
      const data = await response.json();

      if (response.ok) {
        setSkills(data.skills || []);
      } else {
        setError(data.error || 'Failed to load skills');
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`);
    }
  };

  const fetchEmployeeSkills = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/employee-skills?email=${encodeURIComponent(user.email)}`);
      const data = await response.json();

      if (response.ok) {
        setEmployeeSkills(data.employee_skills || []);
      } else {
        setError(data.error || 'Failed to load your skills');
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = async () => {
    if (!selectedSkill || !proficiencyLevel) {
      alert('Please select a skill and proficiency level');
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/performance-service/add-skill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_email: user.email,
          skill_id: selectedSkill,
          proficiency_level: proficiencyLevel,
          years_of_experience: yearsOfExperience
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage('Skill added successfully! It will be pending verification by your manager.');
        setAddDialogOpen(false);
        setSelectedSkill('');
        setProficiencyLevel(0);
        setYearsOfExperience(0);
        fetchEmployeeSkills(); // Refresh the skills list
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        alert(data.error || 'Failed to add skill');
      }
    } catch (err) {
      alert(`Connection error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const getProficiencyLabel = (level) => {
    const labels = {
      1: 'Beginner',
      2: 'Novice',
      3: 'Intermediate',
      4: 'Advanced',
      5: 'Expert'
    };
    return labels[level] || 'Unknown';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Verified': return 'success';
      case 'Pending': return 'warning';
      default: return 'default';
    }
  };

  // Group skills by category
  const skillsByCategory = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) {
      acc[skill.category] = [];
    }
    acc[skill.category].push(skill);
    return acc;
  }, {});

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
            Skills Management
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

        <Box sx={{ mb: 4 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setAddDialogOpen(true)}
            sx={{ mb: 2 }}
          >
            Add New Skill
          </Button>
        </Box>

        <Typography variant="h5" gutterBottom>
          Your Skills
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : employeeSkills.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body1" color="textSecondary">
              No skills added yet. Click "Add New Skill" to get started!
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {employeeSkills.map((skill) => (
              <Grid item xs={12} sm={6} md={4} key={skill.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" component="div" gutterBottom>
                      {skill.skill_name}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                      {skill.category}
                    </Typography>
                    <Box sx={{ mb: 1 }}>
                      <Typography variant="body2" sx={{ mb: 0.5 }}>
                        Proficiency: {getProficiencyLabel(skill.proficiency_level)}
                      </Typography>
                      <Rating value={skill.proficiency_level} readOnly size="small" />
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Experience: {skill.years_of_experience} years
                    </Typography>
                    <Chip
                      label={skill.verification_status}
                      color={getStatusColor(skill.verification_status)}
                      size="small"
                    />
                    {skill.verifier_name && (
                      <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                        Verified by: {skill.verifier_name}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Add Skill Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth={false} fullWidth>
        <DialogTitle>Add New Skill</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Select Skill</InputLabel>
              <Select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                label="Select Skill"
              >
                {Object.entries(skillsByCategory).map(([category, categorySkills]) => [
                  <MenuItem key={category} disabled>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                      {category}
                    </Typography>
                  </MenuItem>,
                  ...categorySkills.map((skill) => (
                    <MenuItem key={skill.id} value={skill.id} sx={{ pl: 4 }}>
                      {skill.skill_name}
                    </MenuItem>
                  ))
                ])}
              </Select>
            </FormControl>

            <Typography component="legend" sx={{ mb: 1 }}>
              Proficiency Level (1-5)
            </Typography>
            <Rating
              name="proficiency"
              value={proficiencyLevel}
              onChange={(event, newValue) => {
                setProficiencyLevel(newValue);
              }}
              size="large"
              sx={{ mb: 2 }}
            />

            <TextField
              label="Years of Experience"
              type="number"
              fullWidth
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(Math.max(0, parseInt(e.target.value) || 0))}
              inputProps={{ min: 0 }}
              sx={{ mb: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleAddSkill}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? <CircularProgress size={20} /> : 'Add Skill'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SkillsManagement;