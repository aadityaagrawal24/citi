const rawBase = import.meta.env.VITE_API_URL || '';
const isLocalHost = rawBase.includes('localhost') || rawBase.includes('127.0.0.1');
const API_BASE_URL = isLocalHost ? '' : rawBase.replace(/\/$/, '');

const buildUrl = (path) => {
  const normalizedPath = path.startsWith('/api') ? path : `/api${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
};

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    const message = data.error || data.message || response.statusText;
    throw new Error(message);
  }
  return data;
};

const get = async (path) => {
  const response = await fetch(buildUrl(path));
  return handleResponse(response);
};

const post = async (path, body) => {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  return handleResponse(response);
};

export const fetchFeedbacks = (email) =>
  get(`/performance-service/feedbacks?email=${encodeURIComponent(email)}`);

export const fetchSkills = () => get('/performance-service/skills');

export const fetchEmployeeSkills = (email) =>
  get(`/performance-service/employee-skills?email=${encodeURIComponent(email)}`);

export const addSkill = (payload) =>
  post('/performance-service/add-skill', payload);

export const fetchTrainingActivities = () => get('/performance-service/training-activities');

export const fetchEmployeeTraining = (email) =>
  get(`/performance-service/employee-training?email=${encodeURIComponent(email)}`);

export const addTraining = (payload) =>
  post('/performance-service/add-training', payload);

export const updateTrainingStatus = (payload) =>
  post('/performance-service/update-training-status', payload);
