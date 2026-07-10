/**
 * VyaparBuddy — Preferences & Financials Service
 *
 * Handles storage, validation and defaults for:
 * 1. Business Financial Setup
 * 2. AI preferences
 * 3. Notification settings
 */

const FINANCIALS_KEY = 'vyaparbuddy_financials';
const AI_PREFS_KEY = 'vyaparbuddy_ai_prefs';
const NOTIFICATION_KEY = 'vyaparbuddy_notifications';

// ─── Defaults ───────────────────────────────────────────────────────────────

const DEFAULT_FINANCIALS = {
  openingCash: '',
  bankBalance: '',
  upiBalance: '',
  walletBalance: '',
  inventoryValue: '',
  outstandingCustomer: '',
  outstandingSupplier: '',
  monthlyRent: '',
  salaryExpense: '',
  electricity: '',
  internet: '',
  transport: '',
  otherExpenses: '',
  financialYear: '2026-27',
  currency: 'INR',
  gstRegistration: 'no',
};

const DEFAULT_AI_PREFS = {
  helpAreas: [], // ['sales', 'inventory', etc.]
  reportLanguage: 'English',
  reportFrequency: 'Weekly',
  inventoryAlerts: true,
  paymentReminders: true,
};

const DEFAULT_NOTIFICATIONS = {
  emailNotifications: true,
  dailyReportTime: '18:00',
  weeklyReportDay: 'Sunday',
  monthlyReportDate: '1',
  pushNotifications: false,
  smsNotifications: false,
  whatsappNotifications: false,
};

// ─── Financial Setup Storage ───────────────────────────────────────────────

function getFinancials() {
  try {
    const raw = localStorage.getItem(FINANCIALS_KEY);
    return raw ? JSON.parse(raw) : { ...DEFAULT_FINANCIALS };
  } catch {
    return { ...DEFAULT_FINANCIALS };
  }
}

function saveFinancials(data) {
  try {
    localStorage.setItem(FINANCIALS_KEY, JSON.stringify(data));
    return { success: true };
  } catch {
    return { success: false, error: 'Storage full' };
  }
}

// ─── AI Preferences Storage ────────────────────────────────────────────────

function getAiPrefs() {
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    return raw ? JSON.parse(raw) : { ...DEFAULT_AI_PREFS };
  } catch {
    return { ...DEFAULT_AI_PREFS };
  }
}

function saveAiPrefs(data) {
  try {
    localStorage.setItem(AI_PREFS_KEY, JSON.stringify(data));
    return { success: true };
  } catch {
    return { success: false, error: 'Storage full' };
  }
}

// ─── Notification Storage ──────────────────────────────────────────────────

function getNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_KEY);
    return raw ? JSON.parse(raw) : { ...DEFAULT_NOTIFICATIONS };
  } catch {
    return { ...DEFAULT_NOTIFICATIONS };
  }
}

function saveNotifications(data) {
  try {
    localStorage.setItem(NOTIFICATION_KEY, JSON.stringify(data));
    return { success: true };
  } catch {
    return { success: false, error: 'Storage full' };
  }
}

// ─── Clear All Preferences ──────────────────────────────────────────────────

function clearAll() {
  localStorage.removeItem(FINANCIALS_KEY);
  localStorage.removeItem(AI_PREFS_KEY);
  localStorage.removeItem(NOTIFICATION_KEY);
}

export const preferencesService = {
  getFinancials,
  saveFinancials,
  getAiPrefs,
  saveAiPrefs,
  getNotifications,
  saveNotifications,
  clearAll,
};
