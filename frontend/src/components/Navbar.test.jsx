import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Navbar from './Navbar';
import React from 'react';

describe('Navbar', () => {
  const mockUser = { email: 'test@citi.com' };
  const mockLogout = vi.fn();
  const mockSwitchToHome = vi.fn();
  const mockSwitchToManager = vi.fn();

  it('renders user email and brand name', () => {
    render(<Navbar user={mockUser} onLogout={mockLogout} onSwitchToHome={mockSwitchToHome} />);
    expect(screen.getByText('Citi')).toBeDefined();
    expect(screen.getByText('test@citi.com')).toBeDefined();
  });

  it('calls onSwitchToHome when brand name is clicked', () => {
    render(<Navbar user={mockUser} onLogout={mockLogout} onSwitchToHome={mockSwitchToHome} />);
    fireEvent.click(screen.getByText('Citi'));
    expect(mockSwitchToHome).toHaveBeenCalled();
  });

  it('calls onLogout when logout button is clicked', () => {
    render(<Navbar user={mockUser} onLogout={mockLogout} onSwitchToHome={mockSwitchToHome} />);
    fireEvent.click(screen.getByText('Logout'));
    expect(mockLogout).toHaveBeenCalled();
  });

  it('renders Management link if onSwitchToManager is provided', () => {
    render(
      <Navbar 
        user={mockUser} 
        onLogout={mockLogout} 
        onSwitchToHome={mockSwitchToHome} 
        onSwitchToManager={mockSwitchToManager} 
      />
    );
    expect(screen.getByText('Management')).toBeDefined();
  });
});
