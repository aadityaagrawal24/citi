import React, { useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box, Container } from '@mui/material';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import SkillsManagement from './pages/SkillsManagement';
import ProjectAssignments from './pages/ProjectAssignments';
import SkillsAnalytics from './pages/SkillsAnalytics';

const theme = createTheme();

function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('home'); // 'home', 'manager', 'skills', 'projects', 'analytics'

  const handleLogin = (userData) => {
    setUser(userData);
    setCurrentView('home'); // Always start with home view
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView('home');
  };

  const switchToManagerView = () => {
    setCurrentView('manager');
  };

  const switchToHomeView = () => {
    setCurrentView('home');
  };

  const switchToSkillsView = () => {
    setCurrentView('skills');
  };

  const switchToProjectsView = () => {
    setCurrentView('projects');
  };

  const switchToAnalyticsView = () => {
    setCurrentView('analytics');
  };

  if (!user) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Login onLogin={handleLogin} />
      </ThemeProvider>
    );
  }

  const isManager = user && ['hr', 'admin', 'manager', 'senior manager'].includes(user.role);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Navbar
          user={user}
          onLogout={handleLogout}
          onSwitchToHome={switchToHomeView}
          onSwitchToManager={isManager ? switchToManagerView : null}
          onSwitchToSkills={switchToSkillsView}
          onSwitchToProjects={isManager ? switchToProjectsView : null}
          onSwitchToAnalytics={isManager ? switchToAnalyticsView : null}
        />
        <Container maxWidth={false} sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
          {currentView === 'manager' && isManager ? (
            <ManagerDashboard
              user={user}
              onLogout={handleLogout}
              onSwitchToHome={switchToHomeView}
              onSwitchToProjects={switchToProjectsView}
              onSwitchToAnalytics={switchToAnalyticsView}
            />
          ) : currentView === 'projects' && isManager ? (
            <ProjectAssignments
              user={user}
              onLogout={handleLogout}
              onSwitchToHome={switchToHomeView}
              onSwitchToManager={switchToManagerView}
              onSwitchToSkills={switchToSkillsView}
              onSwitchToProjects={switchToProjectsView}
              onSwitchToAnalytics={switchToAnalyticsView}
            />
          ) : currentView === 'analytics' && isManager ? (
            <SkillsAnalytics
              user={user}
              onLogout={handleLogout}
              onSwitchToHome={switchToHomeView}
              onSwitchToManager={switchToManagerView}
              onSwitchToSkills={switchToSkillsView}
              onSwitchToProjects={switchToProjectsView}
              onSwitchToAnalytics={switchToAnalyticsView}
            />
          ) : currentView === 'skills' ? (
            <SkillsManagement
              user={user}
              onLogout={handleLogout}
              onSwitchToHome={switchToHomeView}
              onSwitchToManager={switchToManagerView}
              onSwitchToSkills={switchToSkillsView}
              onSwitchToProjects={switchToProjectsView}
              onSwitchToAnalytics={switchToAnalyticsView}
            />
          ) : (
            <Home
              user={user}
              onLogout={handleLogout}
              onSwitchToManager={isManager ? switchToManagerView : null}
              onSwitchToSkills={switchToSkillsView}
              onSwitchToProjects={isManager ? switchToProjectsView : null}
              onSwitchToAnalytics={isManager ? switchToAnalyticsView : null}
            />
          )}
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
