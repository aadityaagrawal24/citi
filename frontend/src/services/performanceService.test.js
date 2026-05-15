import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as performanceService from './performanceService';

// Mock fetch
global.fetch = vi.fn();

describe('performanceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetchFeedbacks calls fetch with correct URL', async () => {
    const mockData = { feedbacks: [] };
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    const result = await performanceService.fetchFeedbacks('test@citi.com');
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/performance-service/feedbacks?email=test%40citi.com'));
    expect(result).toEqual(mockData);
  });

  it('fetchSkills calls fetch with correct URL', async () => {
    const mockData = { skills: [] };
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    const result = await performanceService.fetchSkills();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/performance-service/skills'));
    expect(result).toEqual(mockData);
  });

  it('addSkill calls fetch with POST and correct body', async () => {
    const mockData = { message: 'Success' };
    const payload = { skill_id: 1, proficiency_level: 3 };
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    const result = await performanceService.addSkill(payload);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/performance-service/add-skill'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
      })
    );
    expect(result).toEqual(mockData);
  });

  it('handleResponse throws error when response is not ok', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      statusText: 'Not Found',
      json: async () => ({ error: 'Not Found' }),
    });

    await expect(performanceService.fetchSkills()).rejects.toThrow('Not Found');
  });
});
