/**
 * VyaparBuddy — Manual Data Service
 *
 * Handles client-side storage, draft autosaves, list persistence,
 * and completion status tracking for all manual setup wizard modules.
 */

const STORAGE_PREFIX = 'vyaparbuddy_manual_';
const STATUS_KEY = 'vyaparbuddy_manual_statuses';

const INITIAL_STATUSES = {
  products: 'not_started',
  customers: 'not_started',
  suppliers: 'not_started',
  employees: 'not_started',
  opening_stock: 'not_started',
  pending_customer_payments: 'not_started',
  pending_supplier_payments: 'not_started',
  opening_cash: 'not_started',
  bank_accounts: 'not_started',
  upi_accounts: 'not_started',
  expenses: 'not_started',
};

// ─── Status Tracking ────────────────────────────────────────────────────────

function getStatuses() {
  try {
    const raw = localStorage.getItem(STATUS_KEY);
    return raw ? JSON.parse(raw) : { ...INITIAL_STATUSES };
  } catch {
    return { ...INITIAL_STATUSES };
  }
}

function updateStatus(moduleId, status) {
  try {
    const current = getStatuses();
    current[moduleId] = status;
    localStorage.setItem(STATUS_KEY, JSON.stringify(current));
    return current;
  } catch {
    return null;
  }
}

// ─── Record Persistence ─────────────────────────────────────────────────────

function saveRecord(moduleId, data) {
  try {
    const key = STORAGE_PREFIX + moduleId;
    const existing = getRecords(moduleId);
    // Add unique ID and timestamp
    const record = {
      ...data,
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      created_at: new Date().toISOString(),
    };
    const updated = [...existing, record];
    localStorage.setItem(key, JSON.stringify(updated));
    updateStatus(moduleId, 'completed');
    return { success: true, count: updated.length };
  } catch {
    return { success: false, error: 'Storage limit reached.' };
  }
}

function getRecords(moduleId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + moduleId);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function deleteRecord(moduleId, recordId) {
  try {
    const existing = getRecords(moduleId);
    const updated = existing.filter((r) => r.id !== recordId);
    localStorage.setItem(STORAGE_PREFIX + moduleId, JSON.stringify(updated));
    if (updated.length === 0) {
      updateStatus(moduleId, 'not_started');
    }
    return updated;
  } catch {
    return [];
  }
}

// ─── Draft Autosave ─────────────────────────────────────────────────────────

function saveDraft(moduleId, data) {
  try {
    const key = STORAGE_PREFIX + 'draft_' + moduleId;
    localStorage.setItem(key, JSON.stringify(data));
    updateStatus(moduleId, 'in_progress');
  } catch {
    // Ignore autosave error silently
  }
}

function getDraft(moduleId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + 'draft_' + moduleId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearDraft(moduleId) {
  localStorage.removeItem(STORAGE_PREFIX + 'draft_' + moduleId);
  const existing = getRecords(moduleId);
  if (existing.length === 0) {
    updateStatus(moduleId, 'not_started');
  } else {
    updateStatus(moduleId, 'completed');
  }
}

// ─── Clear All ──────────────────────────────────────────────────────────────

function resetAll() {
  localStorage.removeItem(STATUS_KEY);
  Object.keys(INITIAL_STATUSES).forEach((key) => {
    localStorage.removeItem(STORAGE_PREFIX + key);
    localStorage.removeItem(STORAGE_PREFIX + 'draft_' + key);
  });
}

// ─── Public API ─────────────────────────────────────────────────────────────

export const manualDataService = {
  getStatuses,
  updateStatus,
  saveRecord,
  getRecords,
  deleteRecord,
  saveDraft,
  getDraft,
  clearDraft,
  resetAll,
};
