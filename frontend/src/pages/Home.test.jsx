import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Home from './Home';
import React from 'react';
import * as performanceService from '../services/performanceService';

// Mock the service
vi.mock('../services/performanceService', () => ({
  fetchFeedbacks: vi.fn(),
  fetchSkills: vi.fn(),
  fetchEmployeeSkills: vi.fn(),
  fetchTrainingActivities: vi.fn(),
  fetchEmployeeTraining: vi.fn(),
  addSkill: vi.fn(),
  addTraining: vi.fn(),
  updateTrainingStatus: vi.fn(),
}));

describe('Home Page', () => {
  const mockUser = { email: 'test@citi.com', role: 'employee' };

  beforeEach(() => {
    vi.clearAllMocks();
    // Default resolves
    performanceService.fetchFeedbacks.mockResolvedValue({ feedbacks: [] });
    performanceService.fetchSkills.mockResolvedValue({ skills: [] });
    performanceService.fetchEmployeeSkills.mockResolvedValue({ employee_skills: [] });
    performanceService.fetchTrainingActivities.mockResolvedValue({ activities: [] });
    performanceService.fetchEmployeeTraining.mockResolvedValue({ employee_training: [] });
  });

  it('renders loading state initially', () => {
    render(<Home user={mockUser} />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders welcome message and sections after loading', async () => {
    render(<Home user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.queryByRole('progressbar')).toBeNull();
    });

    expect(screen.getByText(/Welcome back/i)).toBeDefined();
    expect(screen.getByText(/Performance Reviews/i)).toBeDefined();
    expect(screen.getByText(/Skills & Proficiencies/i)).toBeDefined();
    expect(screen.getByText(/Learning & Development/i)).toBeDefined();
  });

  it('displays error message if feedback fetch fails', async () => {
    performanceService.fetchFeedbacks.mockRejectedValue(new Error('API Error'));
    
    render(<Home user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('API Error')).toBeDefined();
    });
  });
});
