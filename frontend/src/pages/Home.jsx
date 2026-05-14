import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Card,
  CardContent,
  Rating,
  Chip,
  Alert,
  CircularProgress,
  Button,
  Grid,
  TextField,
  LinearProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  fetchFeedbacks,
  fetchSkills,
  fetchEmployeeSkills,
  addSkill,
  fetchTrainingActivities,
  fetchEmployeeTraining,
  addTraining,
  updateTrainingStatus,
} from '../services/performanceService';

const Home = ({ user, onLogout, onSwitchToManager, onSwitchToSkills, onSwitchToProjects, onSwitchToAnalytics }) => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState('');
  const [ratingFilter, setRatingFilter] = useState(0); // 0 means all
  const [skills, setSkills] = useState([]);
  const [employeeSkills, setEmployeeSkills] = useState([]);
  const [skillsError, setSkillsError] = useState('');
  const [employeeSkillsError, setEmployeeSkillsError] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [proficiencyLevel, setProficiencyLevel] = useState(0);
  const [yearsOfExperience, setYearsOfExperience] = useState(0);
  const [skillSuccessMessage, setSkillSuccessMessage] = useState('');
  const [skillLoading, setSkillLoading] = useState(true);

  const [trainingActivities, setTrainingActivities] = useState([]);
  const [employeeTraining, setEmployeeTraining] = useState([]);
  const [trainingError, setTrainingError] = useState('');
  const [employeeTrainingError, setEmployeeTrainingError] = useState('');
  const [selectedTraining, setSelectedTraining] = useState('');
  const [trainingNotes, setTrainingNotes] = useState('');
  const [trainingSuccessMessage, setTrainingSuccessMessage] = useState('');
  const [trainingLoading, setTrainingLoading] = useState(true);

  useEffect(() => {
    if (!user?.email) {
      return;
    }

    const loadPageData = async () => {
      setFeedbackError('');
      setSkillsError('');
      setEmployeeSkillsError('');
      setTrainingError('');
      setEmployeeTrainingError('');
      setLoading(true);
      setSkillLoading(true);
      setTrainingLoading(true);

      try {
        const feedbackPromise = fetchFeedbacks(user.email);
        const skillsPromise = fetchSkills();
        const employeeSkillsPromise = fetchEmployeeSkills(user.email);
        const trainingActivitiesPromise = fetchTrainingActivities();
        const employeeTrainingPromise = fetchEmployeeTraining(user.email);

        const [
          feedbackData,
          skillsData,
          employeeSkillsData,
          trainingActivitiesData,
          employeeTrainingData
        ] = await Promise.all([
          feedbackPromise.catch((err) => ({ error: err })),
          skillsPromise.catch((err) => ({ error: err })),
          employeeSkillsPromise.catch((err) => ({ error: err })),
          trainingActivitiesPromise.catch((err) => ({ error: err })),
          employeeTrainingPromise.catch((err) => ({ error: err })),
        ]);

        if (feedbackData && feedbackData.error) {
          setFeedbackError(feedbackData.error.message || 'Failed to load performance reviews');
          setFeedbacks([]);
        } else {
          setFeedbacks(feedbackData.feedbacks || []);
        }

        if (skillsData && skillsData.error) {
          setSkillsError(skillsData.error.message || 'Failed to load skills');
          setSkills([]);
        } else {
          setSkills(skillsData.skills || []);
        }

        if (employeeSkillsData && employeeSkillsData.error) {
          setEmployeeSkillsError(employeeSkillsData.error.message || 'Failed to load your skills');
          setEmployeeSkills([]);
        } else {
          setEmployeeSkills(employeeSkillsData.employee_skills || []);
        }

        if (trainingActivitiesData && trainingActivitiesData.error) {
          setTrainingError(trainingActivitiesData.error.message || 'Failed to load training activities');
          setTrainingActivities([]);
        } else {
          setTrainingActivities(trainingActivitiesData.activities || []);
        }

        if (employeeTrainingData && employeeTrainingData.error) {
          setEmployeeTrainingError(employeeTrainingData.error.message || 'Failed to load your training');
          setEmployeeTraining([]);
        } else {
          setEmployeeTraining(employeeTrainingData.employee_training || []);
        }
      } catch (err) {
        setFeedbackError(err.message || 'Unable to load page data');
      } finally {
        setLoading(false);
        setSkillLoading(false);
        setTrainingLoading(false);
      }
    };

    loadPageData();
  }, [user]);

  const filteredFeedbacks = useMemo(() => {
    return ratingFilter === 0
      ? feedbacks
      : feedbacks.filter((f) => Math.floor(f.rating) === ratingFilter);
  }, [feedbacks, ratingFilter]);

  const getProficiencyLabel = (level) => {
    const labels = {
      1: 'Beginner',
      2: 'Novice',
      3: 'Intermediate',
      4: 'Advanced',
      5: 'Expert',
    };
    return labels[level] || 'Unknown';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Verified':
        return 'success';
      case 'Pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const handleAddSkill = async () => {
    if (!selectedSkill || !proficiencyLevel) {
      alert('Please select a skill and proficiency level');
      return;
    }

    try {
      await addSkill({
        employee_email: user.email,
        skill_id: selectedSkill,
        proficiency_level: proficiencyLevel,
        years_of_experience: yearsOfExperience,
      });

      setSkillSuccessMessage('Skill added successfully! Pending verification.');
      setSelectedSkill('');
      setProficiencyLevel(0);
      setYearsOfExperience(0);
      setSkillLoading(true);
      const employeeSkillsData = await fetchEmployeeSkills(user.email);
      setEmployeeSkills(employeeSkillsData.employee_skills || []);
      setSkillLoading(false);
      setTimeout(() => setSkillSuccessMessage(''), 3000);
    } catch (err) {
      alert(err.message || 'Connection error');
    }
  };

  const handleAddTraining = async () => {
    if (!selectedTraining) {
      alert('Please select a training activity');
      return;
    }

    try {
      await addTraining({
        employee_email: user.email,
        training_activity_id: selectedTraining,
        notes: trainingNotes,
      });

      setTrainingSuccessMessage('Training activity added successfully!');
      setSelectedTraining('');
      setTrainingNotes('');
      setTrainingLoading(true);
      const employeeTrainingData = await fetchEmployeeTraining(user.email);
      setEmployeeTraining(employeeTrainingData.employee_training || []);
      setTrainingLoading(false);
      setTimeout(() => setTrainingSuccessMessage(''), 3000);
    } catch (err) {
      alert(err.message || 'Connection error');
    }
  };

  const handleUpdateTrainingStatus = async (trainingId, newStatus) => {
    try {
      const payload = {
        training_id: trainingId,
        status: newStatus,
        completion_date: newStatus === 'Completed' ? new Date().toISOString().split('T')[0] : null,
      };
      await updateTrainingStatus(payload);

      setTrainingLoading(true);
      const employeeTrainingData = await fetchEmployeeTraining(user.email);
      setEmployeeTraining(employeeTrainingData.employee_training || []);
      setTrainingLoading(false);
    } catch (err) {
      alert(err.message || 'Failed to update training status');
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
    <Box sx={{ mt: 0 }}>
      <Box sx={{ mt: 4, mb: 4 }}>
        <Chip
          label={`Role: ${user.role}`}
          color="primary"
          sx={{ mb: 3 }}
        />

        <Typography variant="h5" gutterBottom>
          Performance Reviews
        </Typography>

        <Grid container spacing={3}>
          {/* Left side: Filter */}
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 2, height: '400px' }}>
              <Typography variant="h6" gutterBottom>
                Filter by Rating
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                  variant={ratingFilter === 0 ? 'contained' : 'outlined'}
                  onClick={() => setRatingFilter(0)}
                  sx={{ justifyContent: 'flex-start' }}
                >
                  All Reviews
                </Button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <Button
                    key={star}
                    variant={ratingFilter === star ? 'contained' : 'outlined'}
                    onClick={() => setRatingFilter(star)}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    <Rating value={star} readOnly size="small" />
                    <Typography sx={{ ml: 1 }}>{star} Star{star > 1 ? 's' : ''}</Typography>
                  </Button>
                ))}
              </Box>
            </Paper>
          </Grid>

          {/* Right side: Reviews */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 2, height: '400px', overflowY: 'auto' }}>
              {feedbackError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {feedbackError}
                </Alert>
              )}

              {loading ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4, gap: 1 }}>
                  <CircularProgress />
                  <Typography variant="body2" color="textSecondary">
                    Fetching performance reviews...
                  </Typography>
                </Box>
              ) : filteredFeedbacks.length === 0 ? (
                <Typography variant="body1" color="textSecondary">
                  No reviews found.
                </Typography>
              ) : (
                <Box>
                  {filteredFeedbacks.map((feedback, index) => (
                    <Card key={index} sx={{ mb: 2 }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                          <Typography variant="h6" component="div">
                            Review by {feedback.reviewer_name}
                          </Typography>
                          <Rating value={feedback.rating} readOnly precision={0.1} />
                        </Box>
                        <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                          Rating: {feedback.rating}/5
                        </Typography>
                        <Typography variant="body1" sx={{ mb: 1 }}>
                          {feedback.feedback}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {new Date(feedback.created_at).toLocaleDateString()}
                        </Typography>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>

        <Box sx={{ mt: 5 }}>
          <Typography variant="h5" gutterBottom>
            Skills Management
          </Typography>

          {skillSuccessMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {skillSuccessMessage}
            </Alert>
          )}

          {(skillsError || employeeSkillsError) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {skillsError || employeeSkillsError}
            </Alert>
          )}

          <Grid container spacing={3}>
            <Grid item xs={12} md={5}>
              <Paper sx={{ p: 3, minHeight: '360px' }}>
                <Typography variant="h6" gutterBottom>
                  Add a Skill
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <FormControl fullWidth>
                    <InputLabel id="skill-select-label">Skill</InputLabel>
                    <Select
                      labelId="skill-select-label"
                      value={selectedSkill}
                      label="Skill"
                      onChange={(e) => setSelectedSkill(e.target.value)}
                    >
                      {skills.map((skill) => (
                        <MenuItem key={skill.id} value={skill.id}>
                          {skill.category} / {skill.skill_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography>Proficiency</Typography>
                    <Rating
                      name="skill-proficiency"
                      value={proficiencyLevel}
                      onChange={(_, value) => setProficiencyLevel(value || 0)}
                    />
                  </Box>

                  <TextField
                    label="Years of Experience"
                    type="number"
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                    inputProps={{ min: 0 }}
                    fullWidth
                  />

                  <Button
                    variant="contained"
                    onClick={handleAddSkill}
                    disabled={!selectedSkill || proficiencyLevel <= 0}
                  >
                    Add Skill
                  </Button>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={7}>
              <Paper sx={{ p: 3, minHeight: '360px' }}>
                <Typography variant="h6" gutterBottom>
                  Your Skills
                </Typography>
                {skillLoading ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4, gap: 1 }}>
                    <CircularProgress />
                    <Typography variant="body2" color="textSecondary">
                      Fetching your skills...
                    </Typography>
                  </Box>
                ) : employeeSkills.length === 0 ? (
                  <Typography variant="body2" color="textSecondary">
                    No skills added yet. Add a skill to start tracking your profile.
                  </Typography>
                ) : (
                  <Grid container spacing={2}>
                    {employeeSkills.map((skill) => (
                      <Grid item xs={12} key={skill.id}>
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
                              label={skill.verification_status || 'Pending'}
                              color={getStatusColor(skill.verification_status)}
                              size="small"
                            />
                            {skill.verifier_name && (
                              <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                                Verified by: {skill.verifier_name}
                              </Typography>
                            )}
                            <Box sx={{ mt: 2 }}>
                              <LinearProgress
                                variant="determinate"
                                value={(skill.proficiency_level / 5) * 100}
                                sx={{ height: 10, borderRadius: 5 }}
                              />
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ mt: 5 }}>
          <Typography variant="h5" gutterBottom>
            Training & Development
          </Typography>

          {trainingSuccessMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {trainingSuccessMessage}
            </Alert>
          )}

          {(trainingError || employeeTrainingError) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {trainingError || employeeTrainingError}
            </Alert>
          )}

          <Grid container spacing={3}>
            <Grid item xs={12} md={5}>
              <Paper sx={{ p: 3, minHeight: '360px' }}>
                <Typography variant="h6" gutterBottom>
                  Add Training Activity
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <FormControl fullWidth>
                    <InputLabel id="training-select-label">Training Activity</InputLabel>
                    <Select
                      labelId="training-select-label"
                      value={selectedTraining}
                      label="Training Activity"
                      onChange={(e) => setSelectedTraining(e.target.value)}
                    >
                      {trainingActivities.map((activity) => (
                        <MenuItem key={activity.id} value={activity.id}>
                          {activity.category} / {activity.activity_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    label="Notes (Optional)"
                    multiline
                    rows={3}
                    value={trainingNotes}
                    onChange={(e) => setTrainingNotes(e.target.value)}
                    placeholder="Any additional notes about this training..."
                    fullWidth
                  />

                  <Button
                    variant="contained"
                    onClick={handleAddTraining}
                    disabled={!selectedTraining}
                  >
                    Add Training Activity
                  </Button>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={7}>
              <Paper sx={{ p: 3, minHeight: '360px' }}>
                <Typography variant="h6" gutterBottom>
                  Your Training Activities
                </Typography>
                {trainingLoading ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 4, gap: 1 }}>
                    <CircularProgress />
                    <Typography variant="body2" color="textSecondary">
                      Fetching your training activities...
                    </Typography>
                  </Box>
                ) : employeeTraining.length === 0 ? (
                  <Typography variant="body2" color="textSecondary">
                    No training activities added yet. Add a training activity to start tracking your development.
                  </Typography>
                ) : (
                  <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                    <Table stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Activity</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Assigned Date</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {employeeTraining.map((training) => (
                          <TableRow key={training.id}>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {training.activity_name}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {training.provider} • {training.duration_hours}h
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={training.category}
                                size="small"
                                color="primary"
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={training.status}
                                size="small"
                                color={
                                  training.status === 'Completed' ? 'success' :
                                  training.status === 'In Progress' ? 'warning' :
                                  training.status === 'Pending' ? 'default' : 'error'
                                }
                              />
                            </TableCell>
                            <TableCell>
                              {new Date(training.assigned_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', gap: 1 }}>
                                {training.status === 'Pending' && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => handleUpdateTrainingStatus(training.id, 'In Progress')}
                                  >
                                    Start
                                  </Button>
                                )}
                                {training.status === 'In Progress' && (
                                  <Button
                                    size="small"
                                    variant="contained"
                                    color="success"
                                    onClick={() => handleUpdateTrainingStatus(training.id, 'Completed')}
                                  >
                                    Complete
                                  </Button>
                                )}
                                {training.status !== 'Completed' && training.status !== 'Cancelled' && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    onClick={() => handleUpdateTrainingStatus(training.id, 'Cancelled')}
                                  >
                                    Cancel
                                  </Button>
                                )}
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Box>
  );
};

export default Home;