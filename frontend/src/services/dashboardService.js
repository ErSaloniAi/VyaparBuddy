/**
 * VyaparBuddy — Dashboard Service
 *
 * Manages state, calculation, and persistence of:
 * 1. Today's transactions (Sales, Purchases, Expenses, Payments)
 * 2. Pending tasks
 * 3. Daily stats summary
 * 4. Setup card display flags
 */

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

// Helper to format current time
function getCurrentFormattedTime() {
  const date = new Date();
  let hours = date.getHours();
  let minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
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

function saveEntry(type, amount, description) {
  try {
    const entries = getTodayEntries();
    const newEntry = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
      type, // 'sale', 'purchase', 'expense', 'payment_in', 'payment_out'
      amount: parseFloat(amount) || 0,
      time: getCurrentFormattedTime(),
      description: description || `${type.charAt(0).toUpperCase() + type.slice(1)} entry`,
    };
    const updated = [newEntry, ...entries];
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));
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

function deleteEntry(id) {
  try {
    const entries = getTodayEntries();
    const updated = entries.filter((e) => e.id !== id);
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

// ─── Stats Calculator ────────────────────────────────────────────────────────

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
