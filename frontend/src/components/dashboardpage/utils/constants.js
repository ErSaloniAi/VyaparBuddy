/* ─── Static reference data + initial app state ─── */
export const STORAGE_KEY = "vyapar_data_v1";

export const CATEGORIES = [
  "Sarees", "Kurtis", "Lehengas", "Dupattas",
  "Ethnic Dresses", "Western Wear", "Accessories", "Other",
];

export const EXP_CATS = [
  "Staff Salary", "Shop Rent", "Transport", "Electricity",
  "Marketing & Ads", "Packaging", "Maintenance", "Miscellaneous",
];

export const PAY_MODES = ["Cash", "UPI", "Card", "Cheque", "Credit/Pending"];

export const SUPPLIERS = [
  "ABC Textiles, Surat", "XYZ Fashion, Ahmedabad", "Surat Weaves Co.",
  "Metro Denim Mills", "Northline Apparel", "Other",
];

export const INIT = {
  business: { name: "Saloni Textiles", owner: "Saloni", gstin: "", address: "", city: "Ahmedabad", phone: "", email: "" },
  products: [],
  customers: [],
  suppliers: [],
  sales: [],
  expenses: [],
  purchases: [],
  payments: [],
  chatHistory: [],
  monthlyTargets: { revenue: 0, profit: 0, orders: 0 },
  fixedExpenses: { rent: 0, salary: 0 },
};
