import axios from 'axios';
import i18n from '../i18n';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port === '5173' ? 'http://127.0.0.1:8000/api' : '/api');

const ACCESS_TOKEN_KEY  = 'vyaparbuddy_access_token';
const REFRESH_TOKEN_KEY = 'vyaparbuddy_refresh_token';
const USER_KEY          = 'vyaparbuddy_user';

// ── These endpoints are public — never retry or clear session on their 401s ──
const PUBLIC_ENDPOINTS = ['/auth/login/', '/auth/register/', '/auth/token/refresh/', '/auth/logout/'];

// ─── Axios instance ───────────────────────────────────────────────────────────

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Session helpers ──────────────────────────────────────────────────────────

function saveSession(data) {
  if (data.access)  localStorage.setItem(ACCESS_TOKEN_KEY,  data.access);
  if (data.refresh) localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
  if (data.user)    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  
  const currentLang = localStorage.getItem('vyaparbuddy_language') || data.user?.language || (data.businesses && data.businesses[0]?.language) || 'en';
  localStorage.setItem('vyaparbuddy_language', currentLang);
  i18n.changeLanguage(currentLang);
  window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
}

function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  if (typeof window !== 'undefined') {
    const path = window.location.pathname;
    if (path !== '/login' && path !== '/register' && path !== '/') {
      window.location.href = '/login';
    }
  }
}

/**
 * Clear ALL VyaparBuddy app state from localStorage.
 * Called before registration so a new account always starts fresh.
 * Preserves the user's selected language.
 */
function clearAllAppState() {
  const preservedLang = localStorage.getItem('vyaparbuddy_language');
  clearSession();
  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('vyaparbuddy_')) keysToRemove.push(key);
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k));
  if (preservedLang) {
    localStorage.setItem('vyaparbuddy_language', preservedLang);
    i18n.changeLanguage(preservedLang);
  }
}

// ─── Request interceptor — attach Bearer token ────────────────────────────────

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — handle 401 / token refresh ───────────────────────

let refreshTokenPromise = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isPublic = PUBLIC_ENDPOINTS.some((u) => original?.url?.includes(u));

    // Never retry login/register public endpoints
    if (isPublic) return Promise.reject(error);

    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (error.response?.status === 401 && refresh && !original._retry) {
      original._retry = true;

      // ─── Cross-Tab Sync & Locking Mechanism ───
      
      // 1. If the access token in localStorage has already changed, it was already refreshed!
      const currentAccessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
      const sentHeader = original.headers.Authorization;
      const sentToken = sentHeader ? sentHeader.replace('Bearer ', '').trim() : '';

      if (currentAccessToken && currentAccessToken !== sentToken) {
        // Retry request immediately with the new token
        original.headers.Authorization = `Bearer ${currentAccessToken}`;
        return api(original);
      }

      // 2. Acquire or wait for the cross-tab refresh lock
      const LOCK_KEY = 'vyaparbuddy_refresh_lock';
      const LOCK_TIMEOUT_MS = 3000; // max time to wait for another tab's refresh
      
      let lockVal = localStorage.getItem(LOCK_KEY);
      let lockTime = lockVal ? parseInt(lockVal, 10) : 0;
      const now = Date.now();

      // If another tab is refreshing (lock is less than 3 seconds old)
      if (lockTime && now - lockTime < LOCK_TIMEOUT_MS) {
        // Wait and poll for the token to be updated or lock released
        const pollStart = Date.now();
        while (Date.now() - pollStart < LOCK_TIMEOUT_MS) {
          await sleep(150);
          const updatedAccessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
          if (updatedAccessToken && updatedAccessToken !== sentToken) {
            original.headers.Authorization = `Bearer ${updatedAccessToken}`;
            return api(original);
          }
          // If the lock has been cleared and no new token, break out to run refresh ourselves
          if (!localStorage.getItem(LOCK_KEY)) {
            break;
          }
        }
      }

      // 3. Acquire lock and run the refresh
      localStorage.setItem(LOCK_KEY, Date.now().toString());

      if (!refreshTokenPromise) {
        refreshTokenPromise = axios
          .post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
          .then(({ data }) => {
            saveSession(data);
            return data.access;
          })
          .catch((refreshErr) => {
            // ONLY clear the session if the refresh token is actually invalid or expired (401 status)
            if (refreshErr.response?.status === 401) {
              clearSession();
            }
            throw refreshErr;
          })
          .finally(() => {
            refreshTokenPromise = null;
            localStorage.removeItem(LOCK_KEY);
          });
      }

      try {
        const newAccessToken = await refreshTokenPromise;
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(original);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }

    // 401 with no valid refresh token (e.g., already logged out or cleared) — clear session silently
    if (error.response?.status === 401) {
      clearSession();
    }

    return Promise.reject(error);
  }
);

// ─── Error message parser ─────────────────────────────────────────────────────

function getErrorMessage(error, fallback) {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (typeof data.message === 'string') return data.message;
  if (typeof data.detail === 'string') return data.detail;

  const pick = (v) => {
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v.find((x) => typeof x === 'string') ?? String(v[0]);
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) { const m = pick(v[k]); if (m) return m; }
    }
    return undefined;
  };

  if (data.non_field_errors) { const m = pick(data.non_field_errors); if (m) return m; }
  const first = Object.keys(data)[0];
  const m = pick(data[first]);
  if (m) return m;
  return fallback;
}

// ─── Auth service ─────────────────────────────────────────────────────────────

export const authService = {

  async register(payload) {
    // Always wipe ALL previous app state so new account starts completely clean.
    clearAllAppState();
    try {
      const { data } = await api.post('/auth/register/', payload);
      saveSession(data);
      return data.user;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Unable to create account. Please try again.'), { cause: error });
    }
  },

  async login({ email, password }) {
    try {
      const { data } = await api.post('/auth/login/', { email, password });
      saveSession(data);
      return data.user;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Invalid email or password.'), { cause: error });
    }
  },

  logout() {
    // Clear local session immediately — server invalidation is fire-and-forget.
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);
    clearSession();
    if (refresh) {
      axios.post(`${API_BASE_URL}/auth/logout/`, { refresh }).catch(() => {});
    }
  },

  getStoredUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
  },

  async updateUserLanguage(lang) {
    localStorage.setItem('vyaparbuddy_language', lang);
    i18n.changeLanguage(lang);
    window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
    if (this.isAuthenticated()) {
      try {
        await api.patch('/auth/language/', { language: lang });
      } catch (err) {
        console.warn('Failed to sync language to backend DB:', err);
      }
    }
  },
};

