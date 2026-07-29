/**
 * VyaparBuddy — Dashboard Service
 *
 * Manages state, calculation, and persistence of today's stats, entries, and tasks.
 */
import { api } from '../api/authService';

const ENTRIES_KEY = 'vyaparbuddy_today_entries';
const TASKS_KEY = 'vyaparbuddy_today_tasks';
const DISMISSED_CARDS_KEY = 'vyaparbuddy_dismissed_dashboard_cards';

const INITIAL_ENTRIES = [
  { id: '1', type: 'sale', amount: 3200, time: '09:20 AM', description: 'Cash Sale - General Store items' },
  { id: '2', type: 'expense', amount: 450, time: '11:15 AM', description: 'Office refreshments' },
  { id: '3', type: 'purchase', amount: 8700, time: '01:10 PM', description: 'Inventory stock replenishment' },
];

const INITIAL_TASKS = [
  { id: 't1', title: 'Collect payment from Rahul Traders', type: 'collection', due: '₹4,500' },
  { id: 't2', title: 'Pay supplier invoice for Mahavir Distributors', type: 'payment', due: '₹12,400' },
  { id: 't3', title: 'Restock Milk & Daily Dairy essentials', type: 'inventory', due: 'Low Stock' },
  { id: 't4', title: 'Approve employee attendance for billing cycle', type: 'hr', due: '2 pending' },
];

function getCurrentFormattedTime() {
  const date = new Date();
  let hours = date.getHours();
  let minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  minutes = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutes} ${ampm}`;
}

// ─── Entries Operations ──────────────────────────────────────────────────────

function getTodayEntries() {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    if (!raw) {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(INITIAL_ENTRIES));
      return [...INITIAL_ENTRIES];
    }
    return JSON.parse(raw);
  } catch {
    return [...INITIAL_ENTRIES];
  }
}

async function saveEntry(type, amount, description) {
  try {
    const entries = getTodayEntries();
    const tempId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9);
    const newEntry = {
      id: tempId,
      type,
      amount: parseFloat(amount) || 0,
      time: getCurrentFormattedTime(),
      description: description || `${type.charAt(0).toUpperCase() + type.slice(1)} entry`,
    };
    const updated = [newEntry, ...entries];
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));

    // ── Asynchronously save to PostgreSQL via Django REST API ──
    try {
      let productUuid = null;
      try {
        const prodRes = await api.get('/products/');
        const prods = prodRes.data.results || prodRes.data;
        if (Array.isArray(prods) && prods.length > 0 && prods[0].uuid) {
          productUuid = prods[0].uuid;
        }
      } catch (e) {
        // Fallback if products endpoint unavailable
      }

      if (type === 'sale') {
        const payload = {
          total_amount: parseFloat(amount) || 0,
          payment_status: 'paid',
          payment_mode: 'cash',
          items: productUuid ? [{ product: productUuid, qty: 1, selling_price: parseFloat(amount) || 0 }] : []
        };
        await api.post('/transactions/invoices/', payload);
      } else if (type === 'purchase') {
        const payload = {
          total_amount: parseFloat(amount) || 0,
          payment_status: 'paid',
          payment_mode: 'bank',
          items: productUuid ? [{ product: productUuid, qty: 1, cost_price: parseFloat(amount) || 0 }] : []
        };
        await api.post('/transactions/bills/', payload);
      } else if (type === 'expense') {
        await api.post('/transactions/expenses/', {
          category: description.split(':')[0] || 'General',
          amount: parseFloat(amount) || 0,
          payment_mode: 'bank',
          description: description
        });
      } else if (type === 'payment_in' || type === 'payment_out') {
        await api.post('/transactions/payments/', {
          party_name: description.split('for ')[1] || 'General Customer',
          type: type,
          amount: parseFloat(amount) || 0,
          payment_mode: 'upi',
          ref_number: 'REF-' + Date.now().toString().slice(-6)
        });
      }
    } catch (backendErr) {
      console.error("Failed to save transaction log to backend:", backendErr);
    }

    return updated;
  } catch {
    return [];
  }
}

function updateEntry(id, data) {
  try {
    const entries = getTodayEntries();
    const updated = entries.map((e) => (e.id === id ? { ...e, ...data } : e));
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

async function deleteEntry(id) {
  try {
    const entries = getTodayEntries();
    const updated = entries.filter((e) => e.id !== id);
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));

    // ── Delete entry from backend asynchronously ──
    try {
      // In a real production backend, we'd lookup by ID. We can call delete on invoices/bills/expenses:
      await api.delete(`/transactions/invoices/${id}/`).catch(() => {});
      await api.delete(`/transactions/bills/${id}/`).catch(() => {});
      await api.delete(`/transactions/expenses/${id}/`).catch(() => {});
      await api.delete(`/transactions/payments/${id}/`).catch(() => {});
    } catch (backendErr) {
      console.error("Failed to delete transaction log on backend:", backendErr);
    }

    return updated;
  } catch {
    return [];
  }
}

function getTodayStats() {
  const entries = getTodayEntries();
  let sales = 0;
  let purchases = 0;
  let expenses = 0;
  let pendingCollections = 0;
  let pendingPayments = 0;

  entries.forEach((e) => {
    if (e.type === 'sale') sales += e.amount;
    if (e.type === 'purchase') purchases += e.amount;
    if (e.type === 'expense') expenses += e.amount;
    if (e.type === 'payment_in') pendingCollections += e.amount;
    if (e.type === 'payment_out') pendingPayments += e.amount;
  });

  const profit = sales - (purchases + expenses);

  return {
    sales,
    purchases,
    expenses,
    profit,
    pendingCollections,
    pendingPayments,
  };
}

// ─── Tasks Operations ────────────────────────────────────────────────────────

function getTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) {
      localStorage.setItem(TASKS_KEY, JSON.stringify(INITIAL_TASKS));
      return [...INITIAL_TASKS];
    }
    return JSON.parse(raw);
  } catch {
    return [...INITIAL_TASKS];
  }
}

function deleteTask(id) {
  try {
    const tasks = getTasks();
    const updated = tasks.filter((t) => t.id !== id);
    localStorage.setItem(TASKS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

// ─── Card Dismissals ─────────────────────────────────────────────────────────

function getDismissedCards() {
  try {
    const raw = localStorage.getItem(DISMISSED_CARDS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function dismissCard(cardId) {
  try {
    const current = getDismissedCards();
    current[cardId] = true;
    localStorage.setItem(DISMISSED_CARDS_KEY, JSON.stringify(current));
    return current;
  } catch {
    return {};
  }
}

export const dashboardService = {
  getTodayEntries,
  saveEntry,
  updateEntry,
  deleteEntry,
  getTodayStats,
  getTasks,
  deleteTask,
  getDismissedCards,
  dismissCard,
};
