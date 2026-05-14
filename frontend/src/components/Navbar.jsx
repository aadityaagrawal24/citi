import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Box,
  Typography,
  Button,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import SearchIcon from '@mui/icons-material/Search';

const Navbar = ({ user, onLogout, onSwitchToHome, onSwitchToManager, onSwitchToSkills, onSwitchToProjects, onSwitchToAnalytics }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <>
      <AppBar
        position="sticky"
        sx={{
          background: '#ffffff',
          color: '#003B70',
          boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        }}
      >
        <Toolbar
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            minHeight: '72px',
          }}
        >
          {/* LEFT LOGO */}
          <Box
            onClick={onSwitchToHome}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer'
            }}
          >
            <Typography
              sx={{
                fontSize: '2rem',
                fontWeight: 700,
                color: '#056DAE',
              }}
            >
              Citi
            </Typography>

            {!isMobile && (
              <Typography
                sx={{
                  fontSize: '1rem',
                  color: '#555',
                }}
              >
                Employee Portal
              </Typography>
            )}
          </Box>

          {/* DESKTOP MENU */}
          {!isMobile ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <Typography
                onClick={onSwitchToHome}
                sx={{
                  cursor: 'pointer',
                  fontWeight: 500,
                  '&:hover': { color: '#056DAE' },
                }}
              >
                Home
              </Typography>

              {onSwitchToManager && (
                <Typography
                  onClick={onSwitchToManager}
                  sx={{
                    cursor: 'pointer',
                    fontWeight: 500,
                    '&:hover': { color: '#056DAE' },
                  }}
                >
                  Management
                </Typography>
              )}

              {onSwitchToProjects && (
                <Typography
                  onClick={onSwitchToProjects}
                  sx={{
                    cursor: 'pointer',
                    fontWeight: 500,
                    '&:hover': { color: '#056DAE' },
                  }}
                >
                  Projects
                </Typography>
              )}

              {onSwitchToAnalytics && (
                <Typography
                  onClick={onSwitchToAnalytics}
                  sx={{
                    cursor: 'pointer',
                    fontWeight: 500,
                    '&:hover': { color: '#056DAE' },
                  }}
                >
                  Analytics
                </Typography>
              )}

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  cursor: 'pointer',
                }}
              >
                <AccountCircleIcon />
                <Typography>{user.email}</Typography>
              </Box>

              <Button
                variant="outlined"
                onClick={onLogout}
                sx={{
                  borderRadius: '25px',
                  textTransform: 'none',
                }}
              >
                Logout
              </Button>
            </Box>
          ) : (
            /* MOBILE MENU BUTTON */
            <IconButton onClick={handleDrawerToggle}>
              <MenuIcon />
            </IconButton>
          )}
        </Toolbar>
      </AppBar>

      {/* MOBILE DRAWER */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={handleDrawerToggle}
      >
        <Box sx={{ width: 250 }}>
          <List>
            <ListItem button onClick={onSwitchToHome}>
              <ListItemText primary="Home" />
            </ListItem>

            {onSwitchToManager && (
              <ListItem button onClick={onSwitchToManager}>
                <ListItemText primary="Management" />
              </ListItem>
            )}

            {onSwitchToSkills && (
              <ListItem button onClick={onSwitchToSkills}>
                <ListItemText primary="Skills" />
              </ListItem>
            )}

            {onSwitchToProjects && (
              <ListItem button onClick={onSwitchToProjects}>
                <ListItemText primary="Projects" />
              </ListItem>
            )}

            {onSwitchToAnalytics && (
              <ListItem button onClick={onSwitchToAnalytics}>
                <ListItemText primary="Analytics" />
              </ListItem>
            )}

            <ListItem button onClick={onLogout}>
              <ListItemText primary="Logout" />
            </ListItem>
          </List>
        </Box>
      </Drawer>
    </>
  );
};

export default Navbar;