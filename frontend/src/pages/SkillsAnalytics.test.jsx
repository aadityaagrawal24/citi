import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import SkillsAnalytics from './SkillsAnalytics';
import React from 'react';
import axios from 'axios';

// Mock axios
vi.mock('axios');

// Mock recharts
vi.mock('recharts', () => ({
  PieChart: ({ children }) => <div>{children}</div>,
  Pie: ({ children }) => <div>{children}</div>,
  Cell: () => <div />,
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  Tooltip: () => <div />,
  Legend: () => <div />,
}));

describe('SkillsAnalytics Page', () => {
  const mockUser = { email: 'hr@citi.com', role: 'hr' };
  const mockData = {
    analytics: {
      total_employees: 10,
      skill_distribution: [
        { name: 'React', category: 'Frontend', count: 8, percentage: 80 }
      ],
      category_distribution: [
        { name: 'Frontend', value: 8 }
      ]
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    axios.get.mockReturnValue(new Promise(() => {})); // Never resolves
    render(<SkillsAnalytics user={mockUser} />);
    expect(screen.getByRole('progressbar')).toBeDefined();
  });

  it('renders analytics data after loading', async () => {
    axios.get.mockResolvedValue({ data: mockData });
    
    render(<SkillsAnalytics user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Skills Distribution Analytics/i })).toBeDefined();
      expect(screen.getByText(/React/i)).toBeDefined();
      expect(screen.getByText(/80%/i)).toBeDefined();
      expect(screen.getByText(/10/i)).toBeDefined(); // Total employees
    });
  });

  it('shows error message on failure', async () => {
    axios.get.mockRejectedValue(new Error('Network Error'));
    
    render(<SkillsAnalytics user={mockUser} />);
    
    await waitFor(() => {
      expect(screen.getByText('Failed to load skills analytics')).toBeDefined();
    });
  });
});
