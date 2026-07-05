import { useEffect, useMemo, useRef, useState } from "react";

const LS_KEY = "vyaparbuddy:data:v1";

function safeNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function monthKey(d = new Date()) {
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  return `${y}-${String(m).padStart(2, "0")}`;
}

function initialState() {
  return {
    business: {
      name: "",
      gstin: "",
      ownerName: "",
      address: "",
    },
    monthlyTargets: {
      revenue: "",
    },

    products: [],
    customers: [],

    // transactions
    sales: [], // {id, date, product, category, qty, price, costPrice, customer, payMode}
    expenses: [], // {id, date, category, amount, description, payMode}
    fixedExpenses: { rent: "", salary: "" },

    payments: [], // {id, date, party, type: receivable|payable, amount, dueDate, payMode, notes, received}
    chatHistory: [], // {id, role: user|ai, content, ts}
  };
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);

    return {
      ...initialState(),
      ...parsed,
      business: { ...initialState().business, ...(parsed.business || {}) },
      monthlyTargets: { ...initialState().monthlyTargets, ...(parsed.monthlyTargets || {}) },
      fixedExpenses: { ...initialState().fixedExpenses, ...(parsed.fixedExpenses || {}) },
      products: Array.isArray(parsed.products) ? parsed.products : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
    };
  } catch {
    return initialState();
  }
}

function persistToLocalStorage(state) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function useVyaparData() {
  const [state, setState] = useState(() =>
    typeof window === "undefined" ? initialState() : loadFromLocalStorage()
  );

  const [chatInput, setChatInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    persistToLocalStorage(state);
  }, [state]);

  useEffect(() => {
    if (!chatEndRef.current) return;
    try {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    } catch {
      // ignore
    }
  }, [state.chatHistory.length]);

  const data = useMemo(() => {
    return {
      business: state.business,
      monthlyTargets: state.monthlyTargets,
      products: state.products,
      customers: state.customers,
      sales: state.sales,
      expenses: state.expenses,
      fixedExpenses: state.fixedExpenses,
      payments: state.payments,
      chatHistory: state.chatHistory,
    };
  }, [state]);

  const allHistory = useMemo(() => {
    const feed = [];

    for (const s of state.sales) {
      feed.push({
        id: `sale:${s.id}`,
        ts: s.date,
        kind: "sale",
        title: `${s.product} (${s.customer || "Walk-in"})`,
        amount: safeNumber(s.qty) * safeNumber(s.price),
        raw: s,
      });
    }

    for (const e of state.expenses) {
      feed.push({
        id: `expense:${e.id}`,
        ts: e.date,
        kind: "expense",
        title: e.category,
        amount: -safeNumber(e.amount),
        raw: e,
      });
    }

    for (const p of state.payments) {
      feed.push({
        id: `payment:${p.id}`,
        ts: p.date,
        kind: "payment",
        title: p.party,
        amount: safeNumber(p.amount) * (p.type === "receivable" ? 1 : -1),
        raw: p,
      });
    }

    return feed.sort((a, b) => (b.ts || "").localeCompare(a.ts || ""));
  }, [state.sales, state.expenses, state.payments]);

  const kpis = useMemo(() => {
    const t = todayISO();
    const mk = monthKey(new Date());

    const salesToday = state.sales.filter((s) => (s.date || "").slice(0, 10) === t);
    const expToday = state.expenses.filter((e) => (e.date || "").slice(0, 10) === t);

    const monthPrefix = `${mk}-`;
    const salesMonth = state.sales.filter(
      (s) => (s.date || "").startsWith(monthPrefix) || (s.date || "").slice(0, 7) === mk
    );
    const expMonth = state.expenses.filter(
      (e) => (e.date || "").startsWith(monthPrefix) || (e.date || "").slice(0, 7) === mk
    );

    const revenueToday = salesToday.reduce(
      (a, s) => a + safeNumber(s.qty) * safeNumber(s.price),
      0
    );
    const todayOrders = salesToday.length;
    const avgBill = todayOrders ? revenueToday / todayOrders : 0;

    const todayExpAmt = expToday.reduce(
      (a, e) => a + safeNumber(e.amount),
      0
    );

    const revenueMonth = salesMonth.reduce(
      (a, s) => a + safeNumber(s.qty) * safeNumber(s.price),
      0
    );

    const expMonthAmt = expMonth.reduce(
      (a, e) => a + safeNumber(e.amount),
      0
    );

    const fixedOverhead =
      safeNumber(state.fixedExpenses.rent) + safeNumber(state.fixedExpenses.salary);

    const monthExpAmt = expMonthAmt + fixedOverhead;

    const profitToday = revenueToday - todayExpAmt;
    const profitMonth = revenueMonth - monthExpAmt;

    const pendingAmt = state.payments
      .filter((p) => p.type === "receivable" && !p.received)
      .reduce((a, p) => a + safeNumber(p.amount), 0);

    const healthScoreBase = revenueMonth - monthExpAmt;
    const healthScore = Math.max(0, Math.min(100, 50 + healthScoreBase / 1000));

    const targetRevenue = safeNumber(state.monthlyTargets.revenue);
    const targetHit = targetRevenue ? revenueMonth / targetRevenue : 0;

    const profitMargin = revenueMonth ? profitMonth / revenueMonth : 0;

    const monthOrders = salesMonth.length;

    return {
      todayStr: t,
      todayRevenue: revenueToday,
      todaySales: salesToday.length,
      todayExp: expToday.length,
      todayOrders,
      avgBill,
      todayExpAmt,
      pendingAmt,

      monthRevenue: revenueMonth,
      monthCOGS: 0,
      monthExpAmt,
      monthProfit: profitMonth,
      profitMargin,
      monthOrders,

      todayProfit: profitToday,
      healthScore,
      targetHit,
    };
  }, [state]);

  const charts = useMemo(() => {
    const mk = monthKey(new Date());
    const salesMonth = state.sales.filter((s) => (s.date || "").slice(0, 7) === mk);

    const salesTrend = (() => {
      const map = new Map();
      for (const s of salesMonth) {
        const day = (s.date || "").slice(0, 10);
        const amt = safeNumber(s.qty) * safeNumber(s.price);
        map.set(day, (map.get(day) || 0) + amt);
      }
      return Array.from(map.entries())
        .map(([day, amt]) => ({ day, amt }))
        .sort((a, b) => a.day.localeCompare(b.day));
    })();

    const topProducts = (() => {
      const map = new Map();
      for (const s of salesMonth) {
        const key = s.product || s.name || "Unknown";
        map.set(key, (map.get(key) || 0) + safeNumber(s.qty) * safeNumber(s.price));
      }
      return Array.from(map.entries())
        .map(([product, revenue]) => ({ product, revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
    })();

    const inventoryStatus = (() => {
      const products = state.products;
      const low = products.filter(
        (p) => safeNumber(p.stock) > 0 && safeNumber(p.stock) <= safeNumber(p.reorderLevel)
      );
      const out = products.filter((p) => safeNumber(p.stock) <= 0);
      const ok = products.filter((p) => safeNumber(p.stock) > safeNumber(p.reorderLevel));
      const total = products.length || 1;
      return { low: low.length, out: out.length, ok: ok.length, total };
    })();

    return { salesTrend, topProducts, inventoryStatus };
  }, [state]);

  const chat = useMemo(() => {
    return {
      chatInput,
      setChatInput,
      aiLoading,
      chatEndRef,
      sendChat: async () => {
        const input = (chatInput || "").trim();
        if (!input || aiLoading) return;

        const userMsg = { id: uid(), role: "user", content: input, ts: new Date().toISOString() };
        setState((s) => ({ ...s, chatHistory: [...s.chatHistory, userMsg] }));
        setChatInput("");
        setAiLoading(true);

        try {
          const res = await fetch("/api/ai/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: input }),
          });
          const json = await res.json();
          const aiText = json?.reply || json?.message || "";

          const aiMsg = {
            id: uid(),
            role: "ai",
            content: aiText || "(No AI reply available)",
            ts: new Date().toISOString(),
          };
          setState((s) => ({ ...s, chatHistory: [...s.chatHistory, aiMsg] }));
        } catch {
          const aiMsg = {
            id: uid(),
            role: "ai",
            content:
              "AI chat backend is not reachable. Local summary: Overview KPIs/Charts are computed from your saved data. Open Payments to see pending receivables and mark them paid.",
            ts: new Date().toISOString(),
          };
          setState((s) => ({ ...s, chatHistory: [...s.chatHistory, aiMsg] }));
        } finally {
          setAiLoading(false);
        }
      },
    };
  }, [aiLoading, chatInput]);

  const mutators = useMemo(() => {
    const remove = (key, id) => {
      setState((s) => {
        if (key === "sales") return { ...s, sales: s.sales.filter((x) => String(x.id) !== String(id)) };
        if (key === "expenses")
          return { ...s, expenses: s.expenses.filter((x) => String(x.id) !== String(id)) };
        if (key === "products")
          return { ...s, products: s.products.filter((x) => String(x.id) !== String(id)) };
        if (key === "customers")
          return { ...s, customers: s.customers.filter((x) => String(x.id) !== String(id)) };
        if (key === "payments")
          return { ...s, payments: s.payments.filter((x) => String(x.id) !== String(id)) };
        return s;
      });
    };

    const push = (key, item) => {
      setState((s) => {
        const withId = { ...item, id: item?.id || uid() };
        if (key === "sales") return { ...s, sales: [withId, ...s.sales] };
        if (key === "expenses") return { ...s, expenses: [withId, ...s.expenses] };
        if (key === "products") return { ...s, products: [withId, ...s.products] };
        if (key === "customers") return { ...s, customers: [withId, ...s.customers] };
        if (key === "payments") return { ...s, payments: [withId, ...s.payments] };
        if (key === "chat") return { ...s, chatHistory: [withId, ...s.chatHistory] };
        return s;
      });
    };

    const updateBusiness = (patch) => {
      setState((s) => ({ ...s, business: { ...s.business, ...(patch || {}) } }));
    };

    const updateTargets = (patch) => {
      setState((s) => ({ ...s, monthlyTargets: { ...s.monthlyTargets, ...(patch || {}) } }));
    };

    const updateFixed = (patch) => {
      setState((s) => ({ ...s, fixedExpenses: { ...s.fixedExpenses, ...(patch || {}) } }));
    };

    const markPaymentPaid = (paymentId) => {
      setState((s) => ({
        ...s,
        payments: s.payments.map((p) =>
          String(p.id) === String(paymentId) ? { ...p, received: true } : p
        ),
      }));
    };

    const clearAllData = () => {
      setState(initialState());
      try {
        localStorage.removeItem(LS_KEY);
      } catch {
        // ignore
      }
    };

    return { push, remove, updateBusiness, updateTargets, updateFixed, markPaymentPaid, clearAllData };
  }, []);

  return {
    data,
    mutators,
    kpis,
    charts,
    allHistory,
    chat,
  };
}

