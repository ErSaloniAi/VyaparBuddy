/**
 * VyaparBuddy — Dashboard Service
 *
 * Manages state, calculation, and persistence of today's stats.
 */
import { api } from '../api/authService';

const DISMISSED_CARDS_KEY = 'vyaparbuddy_dismissed_dashboard_cards';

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

async function saveEntry(type, amount, description) {
  try {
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

    return true;
  } catch {
    return false;
  }
}

function getTodayStats() {
  return {
    sales: 0,
    purchases: 0,
    expenses: 0,
    profit: 0,
  };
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
  } catch {
    // Ignore storage errors
  }
}

function resetDismissedCards() {
  try {
    localStorage.removeItem(DISMISSED_CARDS_KEY);
  } catch {
    // Ignore storage errors
  }
}

// ─── Backward Compatibility Stubs ─────────────────────────────────────────────
function getTodayEntries() {
  return [];
}

function updateEntry() {
  return false;
}

function deleteEntry() {
  return false;
}

function getTasks() {
  return [];
}

function deleteTask() {
  return false;
}

export const dashboardService = {
  saveEntry,
  getTodayStats,
  getDismissedCards,
  dismissCard,
  resetDismissedCards,

  // Compatibility exports
  getTodayEntries,
  updateEntry,
  deleteEntry,
  getTasks,
  deleteTask,
};
