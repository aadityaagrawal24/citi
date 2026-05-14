import React, { useState } from 'react';
import {
    Box,
    TextField,
    Button,
    Typography,
    Container,
    Paper,
    Alert,
    CircularProgress,
} from '@mui/material';

const Login = ({ onLogin }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [userRole, setUserRole] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        setError('');
        setSuccessMessage('');
        setLoading(true);

        try {
            // Call backend API
            const response = await fetch('/api/performance-service/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email,
                    password,
                }),
            });

            const data = await response.json();

            if (response.ok && data.role) {
                setUserRole(data.role);

                // Redirect immediately
                onLogin({ email: data.email, role: data.role });
            } else {
                setError(data.error || 'Login failed. Please check your credentials.');
            }
        } catch (err) {
            setError(`Connection error: ${err.message}. Make sure the backend is running.`);
        } finally {
            setLoading(false);
        }
    };

    return (
    <Box
        sx={{
            minHeight: '100vh',
            // width: '100%',
            background: 'linear-gradient(135deg, #0a2342 0%, #174a7c 100%)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 2,
        }}
    >
        <Container>
            <Paper
                elevation={6}
                sx={{
                    width: '100%',
                    borderRadius: '20px',
                    padding: {
                        xs: 3,
                        sm: 4,
                        md: 5,
                    },
                    backgroundColor: '#ffffff',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                }}
            >
                <Typography
                    variant="h4"
                    sx={{
                        textAlign: 'center',
                        fontWeight: 700,
                        color: '#003B70',
                        mb: 4,
                        fontSize: {
                            xs: '1.8rem',
                            sm: '2.2rem',
                        },
                    }}
                >
                    Sign On
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                    <Typography
                        sx={{
                            fontSize: 14,
                            fontWeight: 600,
                            mb: 1,
                            color: '#333',
                        }}
                    >
                        User ID
                    </Typography>

                    <TextField
                        fullWidth
                        placeholder="Enter User ID"
                        variant="outlined"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                        sx={{
                            mb: 3,
                            '& .MuiOutlinedInput-root': {
                                borderRadius: '12px',
                                backgroundColor: '#fff',
                            },
                        }}
                    />

                    <Typography
                        sx={{
                            fontSize: 14,
                            fontWeight: 600,
                            mb: 1,
                            color: '#333',
                        }}
                    >
                        Password
                    </Typography>

                    <TextField
                        fullWidth
                        type="password"
                        placeholder="Enter Password"
                        variant="outlined"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        sx={{
                            mb: 2,
                            '& .MuiOutlinedInput-root': {
                                borderRadius: '12px',
                                backgroundColor: '#fff',
                            },
                        }}
                    />

                    <Box
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 1,
                            mb: 3,
                        }}
                    >
                        

                        <Typography
                            sx={{
                                fontSize: 14,
                                color: '#056DAE',
                                cursor: 'pointer',
                            }}
                        >
                            Forgot Password?
                        </Typography>
                    </Box>

                    <Button
                        type="submit"
                        fullWidth
                        disabled={loading}
                        sx={{
                            backgroundColor: '#056DAE',
                            color: '#fff',
                            height: 52,
                            borderRadius: '40px',
                            fontSize: '1rem',
                            fontWeight: 600,
                            textTransform: 'none',
                            transition: '0.3s',
                            '&:hover': {
                                backgroundColor: '#045a91',
                                transform: 'translateY(-2px)',
                            },
                        }}
                    >
                        {loading ? (
                            <CircularProgress size={24} color="inherit" />
                        ) : (
                            'Sign On'
                        )}
                    </Button>

                    
                </Box>
            </Paper>
        </Container>
    </Box>
);
};

export default Login;