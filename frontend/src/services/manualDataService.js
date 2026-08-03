/**
 * VyaparBuddy — Manual Data Service
 *
 * Handles client-side storage, draft autosaves, list persistence,
 * and completion status tracking for all manual setup wizard modules.
 */
import { api } from '../api/authService';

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

async function saveRecord(moduleId, data) {
  try {
    const key = STORAGE_PREFIX + moduleId;
    const existing = getRecords(moduleId);
    const tempId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11);
    
    const record = {
      ...data,
      id: tempId,
      created_at: new Date().toISOString(),
    };
    
    const updated = [...existing, record];
    localStorage.setItem(key, JSON.stringify(updated));
    updateStatus(moduleId, 'completed');

    // ── Post to Django backend asynchronously ──
    try {
      if (moduleId === 'products') {
        await api.post('/products/', {
          product_name: data.product_name,
          sku: data.sku,
          barcode: data.barcode || '',
          unit: data.unit || 'pcs',
          cost_price: parseFloat(data.cost_price) || 0,
          selling_price: parseFloat(data.selling_price) || 0,
          min_stock: parseFloat(data.min_stock) || 5,
          location: data.location || ''
        });
      } else if (moduleId === 'customers') {
        await api.post('/customers/', {
          customer_name: data.customer_name,
          phone: data.phone || '',
          email: data.email || '',
          address: data.address || '',
          gstin: data.gstin || '',
          credit_limit: parseFloat(data.credit_limit) || 100000,
          opening_balance: parseFloat(data.opening_balance) || 0
        });
      } else if (moduleId === 'suppliers') {
        await api.post('/suppliers/', {
          supplier_name: data.supplier_name,
          phone: data.phone || '',
          email: data.email || '',
          address: data.address || '',
          gstin: data.gstin || '',
          opening_balance: parseFloat(data.opening_balance) || 0
        });
      }
    } catch (backendErr) {
      console.error(`Failed to persist ${moduleId} to backend:`, backendErr);
    }

    return { success: true, count: updated.length };
  } catch (err) {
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

async function deleteRecord(moduleId, recordId) {
  try {
    const existing = getRecords(moduleId);
    const updated = existing.filter((r) => r.id !== recordId);
    localStorage.setItem(STORAGE_PREFIX + moduleId, JSON.stringify(updated));
    if (updated.length === 0) {
      updateStatus(moduleId, 'not_started');
    }

    // ── Delete on backend asynchronously ──
    try {
      if (moduleId === 'products') {
        await api.delete(`/products/${recordId}/`);
      } else if (moduleId === 'customers') {
        await api.delete(`/customers/${recordId}/`);
      } else if (moduleId === 'suppliers') {
        await api.delete(`/suppliers/${recordId}/`);
      }
    } catch (backendErr) {
      console.error(`Failed to delete ${moduleId} on backend:`, backendErr);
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
  try {
    localStorage.removeItem(STORAGE_PREFIX + 'draft_' + moduleId);
  } catch {
    // Ignore
  }
}

// Helper to safely unwrap DRF cursor pagination responses or raw arrays
const unwrapResponse = (resData) => Array.isArray(resData) ? resData : (resData?.results && Array.isArray(resData.results) ? resData.results : []);

async function fetchRecords(moduleId) {
  try {
    let endpoint = '';
    if (moduleId === 'products') endpoint = '/products/';
    else if (moduleId === 'customers') endpoint = '/customers/';
    else if (moduleId === 'suppliers') endpoint = '/suppliers/';

    if (endpoint) {
      const { data } = await api.get(endpoint);
      const list = unwrapResponse(data);
      localStorage.setItem(STORAGE_PREFIX + moduleId, JSON.stringify(list));
      if (list.length > 0) updateStatus(moduleId, 'completed');
      return list;
    }
  } catch (err) {
    console.error(`Failed to fetch ${moduleId} from backend:`, err);
  }
  return getRecords(moduleId);
}

function resetAll() {
  try {
    localStorage.removeItem(STATUS_KEY);
    Object.keys(INITIAL_STATUSES).forEach(mod => {
      localStorage.removeItem(STORAGE_PREFIX + mod);
      localStorage.removeItem(STORAGE_PREFIX + mod + '_draft');
    });
  } catch (err) {
    console.error('Failed to reset manualDataService:', err);
  }
}

export const manualDataService = {
  getStatuses,
  updateStatus,
  saveRecord,
  getRecords,
  fetchRecords,
  deleteRecord,
  saveDraft,
  getDraft,
  clearDraft,
  resetAll,
};
