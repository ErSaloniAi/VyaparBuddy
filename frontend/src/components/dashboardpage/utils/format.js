/* ─── Formatting & id helpers (unchanged logic, just relocated) ─── */
export const today = () => new Date().toISOString().split("T")[0];

export const ts = () =>
  new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

export const fmtINR = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

export const uid = () => Math.random().toString(36).slice(2, 9);
