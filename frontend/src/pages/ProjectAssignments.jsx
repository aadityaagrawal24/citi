import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Container,
  Card,
  CardContent,
  Button,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  Grid,
  Chip,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tooltip,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import AddIcon from '@mui/icons-material/Add';
import axios from 'axios';

const ProjectAssignments = ({ user, onLogout, onSwitchToHome, onSwitchToManager, onSwitchToSkills, onSwitchToProjects, onSwitchToAnalytics }) => {
  const [projectsStatus, setProjectsStatus] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Create Project State
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    requiredSkills: [] // { skill_id: '', level: 3 }
  });

  // Assign Project State
  const [assignment, setAssignment] = useState({
    projectId: '',
    employeeEmail: '',
    role: 'Contributor'
  });

  useEffect(() => {
    if (user?.email) {
      fetchInitialData();
    }
  }, [user]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [statusRes, empRes, skillsRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/api/performance-service/team-project-status?manager=${user.email}`),
        axios.get(`${import.meta.env.VITE_API_URL}/api/performance-service/employees?manager=${user.email}`),
        axios.get(`${import.meta.env.VITE_API_URL}/api/performance-service/skills`)
      ]);
      
      setProjectsStatus(statusRes.data.project_status || []);
      setEmployees(empRes.data.employees || []);
      setAllSkills(skillsRes.data.skills || []);
    } catch (err) {
      setError('Failed to fetch dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkillToProject = () => {
    setNewProject({
      ...newProject,
      requiredSkills: [...newProject.requiredSkills, { skill_id: '', level: 3 }]
    });
  };

  const handleRemoveSkillFromProject = (index) => {
    const updated = [...newProject.requiredSkills];
    updated.splice(index, 1);
    setNewProject({ ...newProject, requiredSkills: updated });
  };

  const handleProjectSkillChange = (index, field, value) => {
    const updated = [...newProject.requiredSkills];
    updated[index][field] = value;
    setNewProject({ ...newProject, requiredSkills: updated });
  };

  const handleCreateProject = async () => {
    if (!newProject.name) {
      setError('Project name is required');
      return;
    }
    
    try {
      setSubmitting(true);
      await axios.post(`${import.meta.env.VITE_API_URL}/api/performance-service/projects`, {
        project_name: newProject.name,
        description: newProject.description,
        start_date: newProject.startDate,
        end_date: newProject.endDate,
        manager_email: user.email,
        required_skills: newProject.requiredSkills
      });
      
      setSuccessMessage('Project created successfully!');
      setNewProject({ name: '', description: '', startDate: '', endDate: '', requiredSkills: [] });
      fetchInitialData();
    } catch (err) {
      setError('Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignProject = async () => {
    if (!assignment.projectId || !assignment.employeeEmail) {
      setError('Please select both project and employee');
      return;
    }

    try {
      setSubmitting(true);
      await axios.post(`${import.meta.env.VITE_API_URL}/api/performance-service/assign-project`, {
        employee_email: assignment.employeeEmail,
        project_id: assignment.projectId,
        role_in_project: assignment.role
      });
      
      setSuccessMessage('Employee assigned to project!');
      setAssignment({ projectId: '', employeeEmail: '', role: 'Contributor' });
      fetchInitialData();
    } catch (err) {
      setError('Failed to assign project');
    } finally {
      setSubmitting(false);
    }
  };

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
          Project & Resource Management
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {successMessage && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage('')}>{successMessage}</Alert>}

        <Grid container spacing={4}>
          {/* Create Project Section */}
          <Grid item xs={12} lg={4}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
              <Typography variant="h6" gutterBottom>Create New Project</Typography>
              <TextField
                fullWidth label="Project Name"
                value={newProject.name}
                onChange={(e) => setNewProject({...newProject, name: e.target.value})}
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth label="Description" multiline rows={2}
                value={newProject.description}
                onChange={(e) => setNewProject({...newProject, description: e.target.value})}
                sx={{ mb: 2 }}
              />
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth label="Start Date" type="date" InputLabelProps={{ shrink: true }}
                    value={newProject.startDate}
                    onChange={(e) => setNewProject({...newProject, startDate: e.target.value})}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth label="End Date" type="date" InputLabelProps={{ shrink: true }}
                    value={newProject.endDate}
                    onChange={(e) => setNewProject({...newProject, endDate: e.target.value})}
                  />
                </Grid>
              </Grid>

              <Typography variant="subtitle2" sx={{ mb: 1 }}>Required Skills</Typography>
              {newProject.requiredSkills.map((skill, index) => (
                <Box key={index} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Skill</InputLabel>
                    <Select
                      value={skill.skill_id}
                      label="Skill"
                      onChange={(e) => handleProjectSkillChange(index, 'skill_id', e.target.value)}
                    >
                      {allSkills.map(s => <MenuItem key={s.id} value={s.id}>{s.skill_name}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <TextField
                    size="small" label="Level" type="number"
                    sx={{ width: 80 }}
                    value={skill.level}
                    onChange={(e) => handleProjectSkillChange(index, 'level', e.target.value)}
                    inputProps={{ min: 1, max: 5 }}
                  />
                  <Button color="error" onClick={() => handleRemoveSkillFromProject(index)}>×</Button>
                </Box>
              ))}
              <Button 
                startIcon={<AddIcon />} 
                onClick={handleAddSkillToProject}
                sx={{ mb: 2 }}
              >
                Add Skill Requirement
              </Button>

              <Button 
                variant="contained" fullWidth 
                onClick={handleCreateProject} 
                disabled={submitting}
                sx={{ backgroundColor: '#056DAE' }}
              >
                {submitting ? <CircularProgress size={24} /> : 'Create Project'}
              </Button>
            </Paper>

            <Paper sx={{ p: 3, mt: 4, borderRadius: 2, boxShadow: 3 }}>
              <Typography variant="h6" gutterBottom>Assign Resource</Typography>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Select Project</InputLabel>
                <Select
                  value={assignment.projectId}
                  label="Select Project"
                  onChange={(e) => setAssignment({...assignment, projectId: e.target.value})}
                >
                  {projectsStatus.map(p => <MenuItem key={p.project_id} value={p.project_id}>{p.project_name}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Select Employee</InputLabel>
                <Select
                  value={assignment.employeeEmail}
                  label="Select Employee"
                  onChange={(e) => setAssignment({...assignment, employeeEmail: e.target.value})}
                >
                  {employees.map(e => <MenuItem key={e.email} value={e.email}>{e.full_name} ({e.designation})</MenuItem>)}
                </Select>
              </FormControl>
              <Button 
                variant="contained" fullWidth 
                onClick={handleAssignProject} 
                disabled={submitting}
                sx={{ backgroundColor: '#056DAE' }}
              >
                {submitting ? <CircularProgress size={24} /> : 'Assign to Project'}
              </Button>
            </Paper>
          </Grid>

          {/* Projects Display Section */}
          <Grid item xs={12} lg={8}>
            <Typography variant="h5" gutterBottom>Active Projects & Resource Matching</Typography>
            {projectsStatus.length === 0 ? (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="textSecondary">No projects managed yet.</Typography>
              </Paper>
            ) : (
              <Box>
                {projectsStatus.map((project) => (
                  <Card key={project.project_id} sx={{ mb: 3, borderRadius: 2, borderLeft: '6px solid #056DAE' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                        <Box>
                          <Typography variant="h6" color="primary">{project.project_name}</Typography>
                          <Typography variant="body2" color="textSecondary">{project.description}</Typography>
                        </Box>
                        <Chip label={project.status} color="info" variant="outlined" />
                      </Box>
                      
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" gutterBottom>Requirements:</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {project.required_skills.map(skill => (
                            <Chip 
                              key={skill.id} 
                              label={`${skill.skill_name} (Lvl ${skill.required_level})`} 
                              size="small" 
                            />
                          ))}
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      <Typography variant="subtitle1" gutterBottom>Assigned Team Members:</Typography>
                      {project.assignments.length === 0 ? (
                        <Typography variant="body2" color="textSecondary">No members assigned yet.</Typography>
                      ) : (
                        <List dense>
                          {project.assignments.map((asgn, idx) => (
                            <ListItem 
                              key={idx}
                              sx={{ 
                                backgroundColor: '#f8f9fa', 
                                mb: 1, 
                                borderRadius: 1,
                                border: '1px solid #eee'
                              }}
                            >
                              <ListItemIcon>
                                {asgn.meets_criteria ? 
                                  <CheckCircleIcon color="success" /> : 
                                  <CancelIcon color="error" />
                                }
                              </ListItemIcon>
                              <ListItemText 
                                primary={asgn.employee_name}
                                secondary={asgn.role}
                              />
                              <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="caption" display="block">
                                  {asgn.meets_criteria ? 
                                    <span style={{ color: 'green' }}>Skill Match OK</span> : 
                                    <span style={{ color: 'red' }}>Skill Gap Detected</span>
                                  }
                                </Typography>
                                {!asgn.meets_criteria && asgn.missing_skills.length > 0 && (
                                  <Tooltip title={asgn.missing_skills.map(s => `${s.skill_name}: Needs ${s.required_level}, Has ${s.proficiency_level}`).join(', ')}>
                                    <Typography variant="caption" sx={{ textDecoration: 'underline', cursor: 'help' }}>
                                      View Gaps
                                    </Typography>
                                  </Tooltip>
                                )}
                              </Box>
                            </ListItem>
                          ))}
                        </List>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </Box>
            )}
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default ProjectAssignments;
