import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const ACCESS_TOKEN_KEY = 'vyaparbuddy_access_token';
const REFRESH_TOKEN_KEY = 'vyaparbuddy_refresh_token';
const USER_KEY = 'vyaparbuddy_user';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function saveSession(data) {
  if (data.access) {
    localStorage.setItem(ACCESS_TOKEN_KEY, data.access);
  }

  if (data.refresh) {
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
  }

  if (data.user) {
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }
}

function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (error.response?.status === 401 && refresh && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh });
        saveSession(data);
        originalRequest.headers.Authorization = `Bearer ${data.access}`;
        return api(originalRequest);
      } catch (refreshError) {
        clearSession();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

function getErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (!data) {
    return fallback;
  }

  if (typeof data.detail === 'string') {
    return data.detail;
  }

  const firstField = Object.keys(data)[0];
  const firstValue = data[firstField];

  if (Array.isArray(firstValue)) {
    return firstValue[0];
  }

  if (typeof firstValue === 'string') {
    return firstValue;
  }

  return fallback;
}

export const authService = {
  async register(payload) {
    try {
      const { data } = await api.post('/auth/register/', payload);
      saveSession(data);
      return data.user;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Unable to create account.'));
    }
  },

  async login({ email, password }) {
    try {
      const { data } = await api.post('/auth/login/', { email, password });
      saveSession(data);
      return data.user;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Invalid email or password.'));
    }
  },

  async logout() {
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

    try {
      if (refresh) {
        await api.post('/auth/logout/', { refresh });
      }
    } finally {
      clearSession();
    }
  },

  async getCurrentUser() {
    try {
      const { data } = await api.get('/auth/me/');
      localStorage.setItem(USER_KEY, JSON.stringify(data));
      return data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Unable to load user profile.'));
    }
  },

  getStoredUser() {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
  },
};
