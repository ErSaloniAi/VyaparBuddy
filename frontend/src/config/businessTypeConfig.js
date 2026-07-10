/**
 * VyaparBuddy — Business Type Configuration
 *
 * This file is the single source of truth for all business-type-driven
 * behavior in the app: modules, dashboard widgets, onboarding questions,
 * default settings, and future AI context.
 *
 * To add a new business type, simply add an entry to BUSINESS_TYPES.
 * No other code changes are required.
 */

// ─── Business Type Definitions ──────────────────────────────────────────────

export const BUSINESS_TYPES = [
  {
    id: 'retail_shop',
    name: 'Retail Shop',
    description: 'General retail & convenience stores',
    icon: '🏪',
    color: '#8B5CF6',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'barcode', question: 'Do you use barcode scanning?', icon: '📊', default: false },
      { id: 'purchase_tracking', question: 'Track purchase orders from suppliers?', icon: '📦', default: true },
      { id: 'multi_store', question: 'Do you have multiple store locations?', icon: '🏬', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'low_stock', 'daily_summary'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Retail shop with walk-in customers, product inventory, supplier purchases',
  },
  {
    id: 'wholesale',
    name: 'Wholesale',
    description: 'Bulk trading & distribution',
    icon: '📦',
    color: '#3B82F6',
    category: 'trading',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'credit_sales', question: 'Do you offer credit to buyers?', icon: '💳', default: true },
      { id: 'bulk_pricing', question: 'Use tiered / bulk pricing?', icon: '📉', default: true },
      { id: 'logistics', question: 'Manage your own delivery logistics?', icon: '🚛', default: false },
    ],
    dashboardWidgets: ['revenue', 'receivables', 'top_customers', 'stock_value'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Wholesale distributor with bulk orders, credit management, supplier network',
  },
  {
    id: 'medical_store',
    name: 'Medical Store',
    description: 'Pharmacy & medical supplies',
    icon: '💊',
    color: '#EF4444',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'expiry_tracking', question: 'Track medicine expiry dates?', icon: '📅', default: true },
      { id: 'batch_numbers', question: 'Record batch numbers?', icon: '🔢', default: true },
      { id: 'prescriptions', question: 'Link sales to prescriptions?', icon: '📋', default: false },
    ],
    dashboardWidgets: ['revenue', 'expiring_soon', 'low_stock', 'daily_summary'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Pharmacy with expiry-sensitive inventory, batch tracking, prescription management',
  },
  {
    id: 'grocery',
    name: 'Grocery',
    description: 'Grocery & FMCG retail',
    icon: '🛒',
    color: '#10B981',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'expenses', 'reports'],
    configQuestions: [
      { id: 'perishables', question: 'Sell perishable / fresh items?', icon: '🥬', default: true },
      { id: 'barcode', question: 'Use barcode scanning?', icon: '📊', default: false },
      { id: 'home_delivery', question: 'Offer home delivery?', icon: '🏠', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'low_stock', 'expenses'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Grocery store with perishable goods, high-frequency sales, local customers',
  },
  {
    id: 'electronics',
    name: 'Electronics',
    description: 'Electronics & gadget store',
    icon: '📱',
    color: '#6366F1',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'serial_numbers', question: 'Track serial numbers?', icon: '🔢', default: true },
      { id: 'warranty', question: 'Manage product warranties?', icon: '🛡️', default: true },
      { id: 'repair_service', question: 'Offer repair services?', icon: '🔧', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'warranty_expiring', 'stock_value'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Electronics retailer with serial tracking, warranty management, repair services',
  },
  {
    id: 'fashion',
    name: 'Fashion & Apparel',
    description: 'Clothing, footwear & accessories',
    icon: '👗',
    color: '#EC4899',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'size_variants', question: 'Track size & color variants?', icon: '🎨', default: true },
      { id: 'seasonal', question: 'Run seasonal collections?', icon: '🌸', default: false },
      { id: 'online_sales', question: 'Sell online as well?', icon: '🌐', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'low_stock', 'customer_insights'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Fashion retailer with variant tracking, seasonal inventory, style trends',
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    description: 'Dine-in, takeaway & delivery',
    icon: '🍽️',
    color: '#F59E0B',
    category: 'food',
    enabledModules: ['inventory', 'sales', 'expenses', 'employees', 'reports'],
    configQuestions: [
      { id: 'delivery', question: 'Offer food delivery?', icon: '🛵', default: true },
      { id: 'table_management', question: 'Manage table reservations?', icon: '🪑', default: false },
      { id: 'kitchen_inventory', question: 'Track kitchen raw materials?', icon: '🧅', default: true },
    ],
    dashboardWidgets: ['revenue', 'orders_today', 'top_dishes', 'expenses'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Restaurant with menu items, delivery, table management, kitchen inventory',
  },
  {
    id: 'cafe',
    name: 'Cafe',
    description: 'Coffee shop & bakery cafe',
    icon: '☕',
    color: '#92400E',
    category: 'food',
    enabledModules: ['inventory', 'sales', 'expenses', 'reports'],
    configQuestions: [
      { id: 'takeaway', question: 'Offer takeaway packaging?', icon: '🥤', default: true },
      { id: 'recipes', question: 'Track recipe / ingredient costs?', icon: '📝', default: false },
      { id: 'loyalty', question: 'Run a loyalty program?', icon: '⭐', default: false },
    ],
    dashboardWidgets: ['revenue', 'orders_today', 'top_items', 'expenses'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Cafe with beverages, baked goods, takeaway, potential loyalty program',
  },
  {
    id: 'manufacturer',
    name: 'Manufacturer',
    description: 'Production & manufacturing',
    icon: '🏭',
    color: '#64748B',
    category: 'production',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'employees', 'expenses', 'reports'],
    configQuestions: [
      { id: 'raw_materials', question: 'Track raw material inventory?', icon: '🧱', default: true },
      { id: 'production_batches', question: 'Manage production batches?', icon: '⚙️', default: true },
      { id: 'quality_check', question: 'Record quality checks?', icon: '✅', default: false },
    ],
    dashboardWidgets: ['revenue', 'production_status', 'raw_material_stock', 'orders_pending'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Manufacturer with raw materials, production batches, finished goods, quality control',
  },
  {
    id: 'distributor',
    name: 'Distributor',
    description: 'Product distribution & logistics',
    icon: '🚚',
    color: '#0891B2',
    category: 'trading',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'route_planning', question: 'Plan delivery routes?', icon: '🗺️', default: false },
      { id: 'warehouse', question: 'Manage warehouse locations?', icon: '🏢', default: true },
      { id: 'returns', question: 'Handle product returns?', icon: '↩️', default: true },
    ],
    dashboardWidgets: ['revenue', 'deliveries_today', 'stock_value', 'receivables'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Distributor with warehousing, delivery logistics, returns management',
  },
  {
    id: 'services',
    name: 'Service Business',
    description: 'Consulting, IT, repairs & services',
    icon: '💼',
    color: '#7C3AED',
    category: 'services',
    enabledModules: ['sales', 'customers', 'employees', 'expenses', 'reports'],
    configQuestions: [
      { id: 'appointments', question: 'Schedule appointments?', icon: '📅', default: false },
      { id: 'project_tracking', question: 'Track projects & milestones?', icon: '📊', default: true },
      { id: 'hourly_billing', question: 'Bill by time / hours?', icon: '⏱️', default: false },
    ],
    dashboardWidgets: ['revenue', 'active_projects', 'receivables', 'expenses'],
    defaultSettings: { inventoryEnabled: false, gstEnabled: true },
    futureAIContext: 'Service business with project management, time tracking, client billing',
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy',
    description: 'Licensed pharmacy & healthcare',
    icon: '🏥',
    color: '#DC2626',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'expiry_tracking', question: 'Track medicine expiry dates?', icon: '📅', default: true },
      { id: 'schedule_drugs', question: 'Manage schedule H / H1 drugs?', icon: '⚠️', default: true },
      { id: 'insurance', question: 'Process insurance claims?', icon: '🏦', default: false },
    ],
    dashboardWidgets: ['revenue', 'expiring_soon', 'low_stock', 'daily_summary'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Licensed pharmacy with regulated drug tracking, expiry management, insurance',
  },
  {
    id: 'hardware',
    name: 'Hardware',
    description: 'Hardware & building materials',
    icon: '🔧',
    color: '#78716C',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'bulk_units', question: 'Sell in bulk / loose units?', icon: '⚖️', default: true },
      { id: 'credit_sales', question: 'Offer credit to contractors?', icon: '💳', default: true },
      { id: 'delivery', question: 'Provide delivery service?', icon: '🚛', default: false },
    ],
    dashboardWidgets: ['revenue', 'receivables', 'top_products', 'stock_value'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Hardware store with bulk units, contractor credit, building materials',
  },
  {
    id: 'jewellery',
    name: 'Jewellery',
    description: 'Gold, silver & precious stones',
    icon: '💎',
    color: '#D97706',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'purity_tracking', question: 'Track gold / silver purity?', icon: '✨', default: true },
      { id: 'making_charges', question: 'Charge separate making charges?', icon: '🔨', default: true },
      { id: 'old_exchange', question: 'Accept old jewellery exchange?', icon: '🔄', default: true },
    ],
    dashboardWidgets: ['revenue', 'metal_rates', 'stock_value', 'top_customers'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Jewellery shop with precious metals, purity tracking, making charges, exchange',
  },
  {
    id: 'bakery',
    name: 'Bakery',
    description: 'Bakery & confectionery',
    icon: '🍞',
    color: '#B45309',
    category: 'food',
    enabledModules: ['inventory', 'sales', 'expenses', 'reports'],
    configQuestions: [
      { id: 'recipes', question: 'Track recipe ingredients?', icon: '📝', default: true },
      { id: 'custom_orders', question: 'Accept custom cake orders?', icon: '🎂', default: true },
      { id: 'wholesale_supply', question: 'Supply to other shops?', icon: '📦', default: false },
    ],
    dashboardWidgets: ['revenue', 'orders_today', 'ingredient_stock', 'top_items'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Bakery with recipes, custom orders, perishable inventory, wholesale supply',
  },
  {
    id: 'stationery',
    name: 'Stationery',
    description: 'Books, supplies & printing',
    icon: '📝',
    color: '#2563EB',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'expenses', 'reports'],
    configQuestions: [
      { id: 'printing', question: 'Offer printing / photocopying?', icon: '🖨️', default: false },
      { id: 'school_supplies', question: 'Sell school / college supplies?', icon: '🎒', default: true },
      { id: 'bulk_orders', question: 'Handle bulk / corporate orders?', icon: '📋', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'low_stock', 'expenses'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Stationery shop with books, supplies, printing services, school orders',
  },
  {
    id: 'furniture',
    name: 'Furniture',
    description: 'Furniture & home decor',
    icon: '🪑',
    color: '#7C2D12',
    category: 'retail',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'custom_orders', question: 'Make custom / made-to-order furniture?', icon: '🪚', default: true },
      { id: 'delivery_install', question: 'Provide delivery & installation?', icon: '🚛', default: true },
      { id: 'showroom', question: 'Manage a physical showroom?', icon: '🏬', default: true },
    ],
    dashboardWidgets: ['revenue', 'orders_pending', 'stock_value', 'receivables'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Furniture business with custom orders, showroom, delivery and installation',
  },
  {
    id: 'automobile',
    name: 'Automobile',
    description: 'Auto parts, repair & services',
    icon: '🚗',
    color: '#1E40AF',
    category: 'services',
    enabledModules: ['inventory', 'sales', 'purchases', 'customers', 'employees', 'expenses', 'reports'],
    configQuestions: [
      { id: 'repair_service', question: 'Provide repair & servicing?', icon: '🔧', default: true },
      { id: 'spare_parts', question: 'Sell spare parts?', icon: '⚙️', default: true },
      { id: 'job_cards', question: 'Use job cards for tracking?', icon: '📋', default: true },
    ],
    dashboardWidgets: ['revenue', 'active_jobs', 'parts_stock', 'receivables'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Automobile workshop with repair services, spare parts, job card tracking',
  },
  {
    id: 'agriculture',
    name: 'Agriculture',
    description: 'Farming supplies & produce trading',
    icon: '🌾',
    color: '#15803D',
    category: 'trading',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'expenses', 'reports'],
    configQuestions: [
      { id: 'seasonal', question: 'Trade seasonal crops?', icon: '🗓️', default: true },
      { id: 'mandi_pricing', question: 'Track mandi / market prices?', icon: '📈', default: true },
      { id: 'farm_inputs', question: 'Sell farm inputs (seeds, fertilizers)?', icon: '🌱', default: false },
    ],
    dashboardWidgets: ['revenue', 'market_prices', 'stock_value', 'seasonal_trends'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Agricultural trading with seasonal crops, mandi pricing, farm inputs',
  },
  {
    id: 'construction',
    name: 'Construction',
    description: 'Construction & contracting',
    icon: '🏗️',
    color: '#EA580C',
    category: 'services',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'employees', 'expenses', 'reports'],
    configQuestions: [
      { id: 'projects', question: 'Manage multiple projects?', icon: '📐', default: true },
      { id: 'labour', question: 'Track labour / daily wages?', icon: '👷', default: true },
      { id: 'materials', question: 'Track construction materials?', icon: '🧱', default: true },
    ],
    dashboardWidgets: ['revenue', 'active_projects', 'material_costs', 'labour_costs'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: true },
    futureAIContext: 'Construction firm with project management, labour tracking, material procurement',
  },
  {
    id: 'custom',
    name: 'Custom Business',
    description: 'Configure your own setup',
    icon: '⚙️',
    color: '#6B7280',
    category: 'other',
    enabledModules: ['inventory', 'sales', 'purchases', 'suppliers', 'customers', 'employees', 'expenses', 'reports'],
    configQuestions: [
      { id: 'inventory', question: 'Do you manage product inventory?', icon: '📦', default: true },
      { id: 'employees', question: 'Do you have employees?', icon: '👥', default: false },
      { id: 'online', question: 'Do you sell online?', icon: '🌐', default: false },
    ],
    dashboardWidgets: ['revenue', 'top_products', 'expenses', 'daily_summary'],
    defaultSettings: { inventoryEnabled: true, gstEnabled: false },
    futureAIContext: 'Custom business type — user will configure modules manually',
  },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

export function getBusinessType(id) {
  return BUSINESS_TYPES.find((t) => t.id === id) || null;
}

export function getBusinessTypesByCategory(category) {
  return BUSINESS_TYPES.filter((t) => t.category === category);
}

export const BUSINESS_CATEGORIES = [
  { id: 'retail', label: 'Retail' },
  { id: 'trading', label: 'Trading & Wholesale' },
  { id: 'food', label: 'Food & Beverage' },
  { id: 'production', label: 'Production' },
  { id: 'services', label: 'Services' },
  { id: 'other', label: 'Other' },
];

// ─── Indian States ──────────────────────────────────────────────────────────

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

// ─── Validation ─────────────────────────────────────────────────────────────

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function validateGSTIN(gstin) {
  if (!gstin) return '';
  const cleaned = gstin.toUpperCase().trim();
  if (cleaned.length !== 15) return 'GSTIN must be 15 characters';
  if (!GSTIN_REGEX.test(cleaned)) return 'Invalid GSTIN format';
  return '';
}

export function validatePhone(phone) {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length !== 10) return 'Phone number must be 10 digits';
  if (!/^[6-9]/.test(cleaned)) return 'Must start with 6, 7, 8, or 9';
  return '';
}

// ─── Onboarding Steps Definition ────────────────────────────────────────────

export const ONBOARDING_STEPS = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'info', label: 'Business Info' },
  { id: 'type', label: 'Business Type' },
  { id: 'config', label: 'Configure' },
  { id: 'ready', label: 'Ready!' },
];
