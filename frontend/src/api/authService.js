import axios from 'axios';
import i18n from '../i18n';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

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

  // Pre-seed onboarding draft with business name so SmartRouteGuard opens dashboard
  const bName = data.user?.business_name || (data.businesses && data.businesses[0]?.name) || 'My Business';
  const ownerName = data.user?.full_name || 'Owner';
  const existingDraft = localStorage.getItem('vyaparbuddy_onboarding_draft');
  if (!existingDraft) {
    localStorage.setItem('vyaparbuddy_onboarding_draft', JSON.stringify({
      data: { businessName: bName, ownerName, businessType: 'retail_apparel' }
    }));
  }
}

function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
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

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isRefreshEndpoint = original?.url?.includes('/auth/token/refresh/');
    const isPublic = PUBLIC_ENDPOINTS.some((u) => original?.url?.includes(u));

    // If refresh token endpoint itself returns 401 (token expired/blacklisted), clear stale session immediately
    if (isRefreshEndpoint && error.response?.status === 401) {
      clearSession();
      return Promise.reject(error);
    }

    // Never retry login/register public endpoints
    if (isPublic && !isRefreshEndpoint) return Promise.reject(error);

    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (error.response?.status === 401 && refresh && !original._retry) {
      original._retry = true;

      if (!refreshTokenPromise) {
        refreshTokenPromise = axios
          .post(`${API_BASE_URL}/auth/token/refresh/`, { refresh })
          .then(({ data }) => {
            saveSession(data);
            return data.access;
          })
          .catch((refreshErr) => {
            clearSession();
            throw refreshErr;
          })
          .finally(() => {
            refreshTokenPromise = null;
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

    // 401 with no valid refresh — clear session silently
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

