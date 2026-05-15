import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Login from './Login';
import React from 'react';

// Mock fetch
global.fetch = vi.fn();

describe('Login Page', () => {
  const mockOnLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders login form', () => {
    render(<Login onLogin={mockOnLogin} />);
    expect(screen.getByRole('heading', { name: /Sign On/i })).toBeDefined();
    expect(screen.getByPlaceholderText('Enter User ID')).toBeDefined();
    expect(screen.getByPlaceholderText('Enter Password')).toBeDefined();
  });

  it('shows error if fields are empty', async () => {
    render(<Login onLogin={mockOnLogin} />);
    fireEvent.click(screen.getByRole('button', { name: /Sign On/i }));
    expect(screen.getByText('Please fill in all fields')).toBeDefined();
  });

  it('calls API and onLogin on success', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ email: 'test@citi.com', role: 'manager' }),
    });

    render(<Login onLogin={mockOnLogin} />);
    
    fireEvent.change(screen.getByPlaceholderText('Enter User ID'), { target: { value: 'test@citi.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter Password'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign On/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/performance-service/login', expect.any(Object));
      expect(mockOnLogin).toHaveBeenCalledWith({ email: 'test@citi.com', role: 'manager' });
    });
  });

  it('shows error message on API failure', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Invalid credentials' }),
    });

    render(<Login onLogin={mockOnLogin} />);
    
    fireEvent.change(screen.getByPlaceholderText('Enter User ID'), { target: { value: 'wrong@citi.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign On/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeDefined();
    });
  });
});
