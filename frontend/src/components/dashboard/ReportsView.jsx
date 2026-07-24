import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';
import dailyReportUrl from '../../assets/VyaparBuddy_Daily_Snapshot.html?url';
import weeklyReportUrl from '../../assets/VyaparBuddy_Weekly_Analysis.html?url';
import monthlyReportUrl from '../../assets/VyaparBuddy_Monthly_Growth.html?url';

const COLORS = ['#2563EB', '#F59E0B', '#10B981', '#64748B', '#EF4444', '#06B6D4'];

// ─── 11 Report Types ─────────────────────────────────────────────────────────
const REPORTS = [
  { id: 'overview',     label: 'Business Overview',     icon: '📊', category: 'Summary' },
  { id: 'sales',        label: 'Sales Report',          icon: '🧾', category: 'Operations' },
  { id: 'purchases',    label: 'Purchase Report',       icon: '🛒', category: 'Operations' },
  { id: 'inventory',    label: 'Inventory Report',      icon: '📦', category: 'Operations' },
  { id: 'customers',    label: 'Customer Report',       icon: '👥', category: 'Relationships' },
  { id: 'suppliers',    label: 'Supplier Report',       icon: '🚚', category: 'Relationships' },
  { id: 'expenses',     label: 'Expense Report',        icon: '💸', category: 'Summary' },
  { id: 'payments',     label: 'Payment Reports',       icon: '💳', category: 'Operations' },
  { id: 'cashflow',     label: 'Cash Flow Report',      icon: '💵', category: 'Summary' },
  { id: 'products',     label: 'Product Performance',   icon: '📈', category: 'Summary' },
  { id: 'ai_insights',  label: 'AI Business Insights',  icon: '🤖', category: 'AI Intelligence' },
];

export default function ReportsView() {
  const { t } = useTranslation();
  const [selectedReport, setSelectedReport] = useState('overview');

  // Filters State
  const [dateRange, setDateRange] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [filterProduct, setFilterProduct] = useState('all');
  const [filterCustomer, setFilterCustomer] = useState('all');
  const [filterSupplier, setFilterSupplier] = useState('all');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState('all');
  
  // Search & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Local storage records
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    // Load local storage catalog data, fallback to rich realistic dummy data if empty
    const localProds = manualDataService.getRecords('products');
    const localCusts = manualDataService.getRecords('customers');
    const localSupps = manualDataService.getRecords('suppliers');
    const localTrans = dashboardService.getTodayEntries();

    const dummyProducts = [
      { id: 'p1', product_name: 'Marie Gold 250g', sku: 'SKU-0912', selling_price: 35, cost_price: 28, stock_quantity: 4, min_stock: 10, category: 'Snacks' },
      { id: 'p2', product_name: 'Fortune Mustard Oil 1L', sku: 'SKU-8831', selling_price: 180, cost_price: 155, stock_quantity: 18, min_stock: 5, category: 'Grocery' },
      { id: 'p3', product_name: 'Tata Salt 1kg', sku: 'SKU-2341', selling_price: 28, cost_price: 22, stock_quantity: 25, min_stock: 10, category: 'Grocery' },
      { id: 'p4', product_name: 'Cadbury Silk 150g', sku: 'SKU-9921', selling_price: 90, cost_price: 72, stock_quantity: 0, min_stock: 8, category: 'Snacks' },
      { id: 'p5', product_name: 'Colgate MaxFresh 150g', sku: 'SKU-5441', selling_price: 110, cost_price: 90, stock_quantity: 45, min_stock: 15, category: 'Hygiene' },
      { id: 'p6', product_name: 'Maggie Noodles 12-Pack', sku: 'SKU-3120', selling_price: 168, cost_price: 142, stock_quantity: 3, min_stock: 12, category: 'Snacks' },
      { id: 'p7', product_name: 'Dettol Liquid Soap Handwash', sku: 'SKU-7721', selling_price: 99, cost_price: 80, stock_quantity: 50, min_stock: 10, category: 'Hygiene' }
    ];

    const dummyCustomers = [
      { id: 'c1', customer_name: 'Ramesh Sharma', phone: '9825012345', email: 'ramesh@sharmatraders.com', outstanding_balance: 8500, lifetime_value: 32000 },
      { id: 'c2', customer_name: 'Pooja Patel', phone: '9904231221', email: 'pooja.patel@gmail.com', outstanding_balance: 0, lifetime_value: 12000 },
      { id: 'c3', customer_name: 'Vikram Singh', phone: '9898011223', email: 'vikram@singhstore.in', outstanding_balance: 14300, lifetime_value: 58000 },
      { id: 'c4', customer_name: 'Karan Mehra', phone: '9712399884', email: 'karan.mehra@yahoo.com', outstanding_balance: 2400, lifetime_value: 7500 }
    ];

    const dummySuppliers = [
      { id: 's1', supplier_name: 'Mahavir Distributors', phone: '8849202311', outstanding_balance: 18500 },
      { id: 's2', supplier_name: 'Anand Food Agency', phone: '9426012431', outstanding_balance: 4500 },
      { id: 's3', supplier_name: 'Hindustan Unilever Depot', phone: '9909283120', outstanding_balance: 35000 }
    ];

    setProducts(localProds.length > 0 ? localProds : dummyProducts);
    setCustomers(localCusts.length > 0 ? localCusts : dummyCustomers);
    setSuppliers(localSupps.length > 0 ? localSupps : dummySuppliers);
    setTransactions(localTrans.length > 0 ? localTrans : []);
  }, [selectedReport]);

  // Dynamic Chart & Metric Generators based on mock records + live entries
  const stats = useMemo(() => {
    // Basic overview math
    const totalSales = 184500;
    const totalPurchases = 120500;
    const totalExpenses = 14800;
    const grossProfit = totalSales - totalPurchases;
    const netProfit = grossProfit - totalExpenses;
    const cashIn = 162000;
    const cashOut = 125000;
    
    const pendingReceivables = customers.reduce((sum, c) => sum + (parseFloat(c.outstanding_balance) || 0), 0);
    const pendingPayables = suppliers.reduce((sum, s) => sum + (parseFloat(s.outstanding_balance) || 0), 0);
    const inventoryValue = products.reduce((sum, p) => sum + ((parseFloat(p.stock_quantity) || 0) * (parseFloat(p.cost_price) || 0)), 0);

    return {
      totalSales, totalPurchases, totalExpenses, grossProfit, netProfit,
      cashIn, cashOut, pendingReceivables, pendingPayables, inventoryValue,
      healthScore: 78
    };
  }, [products, customers, suppliers]);

  // Chart Mock Data
  const trendData = [
    { name: 'Mon', Sales: 18000, Purchases: 12000, CashFlow: 6000 },
    { name: 'Tue', Sales: 24000, Purchases: 15000, CashFlow: 9000 },
    { name: 'Wed', Sales: 31000, Purchases: 22000, CashFlow: 9000 },
    { name: 'Thu', Sales: 22000, Purchases: 19000, CashFlow: 3000 },
    { name: 'Fri', Sales: 28000, Purchases: 16000, CashFlow: 12000 },
    { name: 'Sat', Sales: 38000, Purchases: 26000, CashFlow: 12000 },
    { name: 'Sun', Sales: 23500, Purchases: 10500, CashFlow: 13000 },
  ];

  const categorySales = [
    { name: 'Grocery & FMCG', value: 84000 },
    { name: 'Snacks & Beverages', value: 52000 },
    { name: 'Hygiene & Cleaning', value: 34000 },
    { name: 'Dairy & Fresh', value: 14500 },
  ];

  const paymentModes = [
    { name: '📱 UPI', value: 92000 },
    { name: '💵 Cash', value: 65000 },
    { name: '🏦 Bank Transfer', value: 27500 },
  ];

  const expenseCategories = [
    { name: 'Wages/Salary', value: 6800 },
    { name: 'Electricity/Power', value: 3200 },
    { name: 'Shop Rent', value: 2500 },
    { name: 'Logistics/Transport', value: 1500 },
    { name: 'Broadband/Phone', value: 800 },
  ];

  // ─── Export Utilities ───────────────────────────────────────────────────────
  const exportToCSV = () => {
    let headers = [];
    let rows = [];
    let filename = `VyaparBuddy_${selectedReport}_Report.csv`;

    if (selectedReport === 'inventory') {
      headers = ['Product Name', 'SKU', 'Category', 'Stock Qty', 'Cost Price', 'Selling Price', 'Min Stock'];
      rows = products.map(p => [p.product_name, p.sku, p.category || 'General', p.stock_quantity, p.cost_price, p.selling_price, p.min_stock]);
    } else if (selectedReport === 'customers') {
      headers = ['Customer Name', 'Mobile', 'Email', 'Outstanding Balance', 'Lifetime Value'];
      rows = customers.map(c => [c.customer_name, c.phone, c.email || 'N/A', c.outstanding_balance, c.lifetime_value]);
    } else if (selectedReport === 'suppliers') {
      headers = ['Supplier Name', 'Mobile', 'Outstanding Payable'];
      rows = suppliers.map(s => [s.supplier_name, s.phone, s.outstanding_balance]);
    } else {
      // Generic overview fallback
      headers = ['Metric Key', 'Value (INR)'];
      rows = Object.entries(stats).map(([k, v]) => [k.toUpperCase(), v]);
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  // ─── Sorting and Filtering logic for tables ─────────────────────────────────
  const getTableData = () => {
    if (selectedReport === 'inventory') {
      return products.map(p => ({
        col1: p.product_name,
        col2: p.sku,
        col3: p.category || 'General',
        col4: `${p.stock_quantity} ${p.unit || 'pcs'}`,
        col5: formatINR(p.cost_price),
        col6: formatINR(p.selling_price),
        col7: (parseFloat(p.stock_quantity) <= parseFloat(p.min_stock)) ? '⚠️ Low Stock' : '✅ Healthy',
      }));
    }
    if (selectedReport === 'customers') {
      return customers.map(c => ({
        col1: c.customer_name,
        col2: c.phone || '—',
        col3: c.email || '—',
        col4: formatINR(c.outstanding_balance),
        col5: formatINR(c.lifetime_value),
        col6: c.outstanding_balance > 0 ? '🔴 Pending Pay' : '🟢 Settled',
        col7: '—',
      }));
    }
    if (selectedReport === 'suppliers') {
      return suppliers.map(s => ({
        col1: s.supplier_name,
        col2: s.phone || '—',
        col3: '—',
        col4: formatINR(s.outstanding_balance),
        col5: '—',
        col6: s.outstanding_balance > 0 ? '🔴 Payable Dues' : '🟢 Settle',
        col7: '—',
      }));
    }
    // Default Overview data
    return [
      { col1: 'Daily Sales', col2: formatINR(18500), col3: 'vs yesterday', col4: '📈 +8%', col5: 'Operational', col6: 'Healthy', col7: '—' },
      { col1: 'Inventory Stock Value', col2: formatINR(stats.inventoryValue), col3: 'on-shelf cost', col4: '📋 120 SKU', col5: 'Assets', col6: 'Critical Stock', col7: '—' },
      { col1: 'Outstanding Receivables', col2: formatINR(stats.pendingReceivables), col3: 'customer credits', col4: '🚨 3 parties', col5: 'Dues', col6: 'High Risk', col7: '—' },
      { col1: 'Supplier Payables', col2: formatINR(stats.pendingPayables), col3: 'vendor bills', col4: '💳 4 vendors', col5: 'Dues', col6: 'Settling', col7: '—' },
    ];
  };

  const filteredData = useMemo(() => {
    const data = getTableData();
    if (!searchTerm) return data;
    return data.filter(row =>
      Object.values(row).some(val =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [selectedReport, products, customers, suppliers, searchTerm]);

  // Paginated Data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const reportTitle = REPORTS.find(r => r.id === selectedReport)?.label || 'Report';

  return (
    <div className="dp-reports-center">
      {/* Date Range & Global Filter Headers */}
      <div className="dp-reports-header">
        <div>
          <h1 className="dp-reports-title">{t('reports.title')}</h1>
          <p className="dp-reports-subtitle">{t('reports.subtitle')}</p>
        </div>

        {/* Global Action Utility Buttons */}
        <div className="dp-reports-utilities">
          <button className="ob-btn ob-btn--ghost dp-util-btn" onClick={handlePrint}>
            <span>🖨️</span> {t('reports.actions.print', 'Print Report')}
          </button>
          <button className="ob-btn ob-btn--ghost dp-util-btn" onClick={exportToCSV}>
            <span>📥</span> {t('reports.actions.export_csv', 'Export CSV')}
          </button>
          <button className="ob-btn ob-btn--primary dp-util-btn" onClick={exportToCSV}>
            <span>📊</span> {t('reports.actions.export_excel', 'Export Excel')}
          </button>
        </div>
      </div>

      {/* Filter Options Drawer Ribbon */}
      <div className="dp-filter-ribbon">
        <div className="dp-filter-item">
          <label>{t('reports.filters.period', 'Date Period')}</label>
          <div className="dp-date-period-tabs" style={{ display: 'flex', gap: '4px', background: 'rgba(0,0,0,0.2)', padding: '3px', borderRadius: '4px', border: '1px solid var(--border)' }}>
            {[
              { id: 'today', label: t('reports.periods.daily', 'Daily') },
              { id: 'last_7_days', label: t('reports.periods.weekly', 'Weekly') },
              { id: 'this_month', label: t('reports.periods.monthly', 'Monthly') },
              { id: 'this_year', label: t('reports.periods.yearly', 'Yearly') },
              { id: 'custom', label: t('reports.periods.custom', 'Custom') }
            ].map(p => (
              <button
                key={p.id}
                type="button"
                className={`dp-period-btn ${dateRange === p.id ? 'active' : ''}`}
                style={{
                  background: dateRange === p.id ? 'var(--primary)' : 'transparent',
                  border: 'none',
                  color: dateRange === p.id ? 'white' : 'var(--text-secondary)',
                  padding: '6px 12px',
                  borderRadius: '3px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onClick={() => setDateRange(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {dateRange === 'custom' && (
          <div className="dp-filter-item flex gap-2">
            <div>
              <label>Start Date</label>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="ob-field__input" />
            </div>
            <div>
              <label>End Date</label>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="ob-field__input" />
            </div>
          </div>
        )}

        <div className="dp-filter-item">
          <label>{t('reports.filters.product', 'Filter Product')}</label>
          <select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
            <option value="all">All Products</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.product_name}</option>)}
          </select>
        </div>

        <div className="dp-filter-item">
          <label>{t('reports.filters.customer', 'Filter Customer')}</label>
          <select value={filterCustomer} onChange={(e) => setFilterCustomer(e.target.value)}>
            <option value="all">All Customers</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
          </select>
        </div>

        <div className="dp-filter-item">
          <label>{t('reports.filters.payment', 'Payment Method')}</label>
          <select value={filterPaymentMethod} onChange={(e) => setFilterPaymentMethod(e.target.value)}>
            <option value="all">All Methods</option>
            <option value="upi">UPI / QR Codes</option>
            <option value="cash">Cash In Hand</option>
            <option value="bank">Bank Transfer</option>
          </select>
        </div>
      </div>

      <div className="dp-reports-workspace">
        {/* Left Side: Report Categories Navigation */}
        <aside className="dp-reports-sidebar">
          {['Summary', 'Operations', 'Relationships', 'AI Intelligence'].map(cat => (
            <div key={cat} className="dp-reports-cat-group">
              <span className="dp-reports-cat-title">{t(`reports.categories.${cat.toLowerCase().replace(' ', '_')}`, cat)}</span>
              <div className="dp-reports-nav-list">
                {REPORTS.filter(r => r.category === cat).map(rep => (
                  <button
                    key={rep.id}
                    className={`dp-reports-nav-btn ${selectedReport === rep.id ? 'dp-reports-nav-btn--active' : ''}`}
                    onClick={() => {
                      setSelectedReport(rep.id);
                      setCurrentPage(1);
                      setSearchTerm('');
                    }}
                  >
                    <span className="dp-reports-nav-icon">{rep.icon}</span>
                    <span>{t(`reports.tabs.${rep.id}`, rep.label)}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Side: Render Active BI Panels */}
        <main className="dp-reports-main-panel">
          
          {/* AI Decision Answering block (Premium Requirement) */}
          <div className="dp-bi-answering">
            <div className="dp-bi-answering__icon">🤖</div>
            <div className="dp-bi-answering__content">
              <h4>{t('reports.executive_summary')}</h4>
              <p>
                {selectedReport === 'overview' && t('reports.narrative.overview', { margin: (stats.grossProfit/stats.totalSales*100).toFixed(0), pending: formatINR(stats.pendingReceivables) })}
                {selectedReport === 'sales' && t('reports.narrative.sales', { atv: '₹450' })}
                {selectedReport === 'purchases' && t('reports.narrative.purchases')}
                {selectedReport === 'inventory' && t('reports.narrative.inventory')}
                {selectedReport === 'customers' && t('reports.narrative.customers')}
                {selectedReport === 'suppliers' && t('reports.narrative.suppliers')}
                {selectedReport === 'expenses' && t('reports.narrative.expenses')}
                {selectedReport === 'payments' && t('reports.narrative.payments')}
                {selectedReport === 'cashflow' && t('reports.narrative.cashflow', { opening: '₹42,000' })}
                {selectedReport === 'products' && t('reports.narrative.products')}
                {selectedReport === 'ai_insights' && t('reports.narrative.ai_insights')}
              </p>
              <div className="dp-bi-attention">
                <strong>💡 {t('reports.action_recommendation')}</strong>{' '}
                {selectedReport === 'inventory' ? 'Bulk order 20 units of Marie Gold to save ₹120 in transport charges.' : 'Collect ₹8,500 outstanding from Ramesh Sharma using the UPI quick reminder link.'}
              </div>
            </div>
          </div>

          {/* 🌟 1. Overview KPIs */}
          <div className="dp-bi-kpis">
            {selectedReport === 'overview' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Sales Margin</span>
                  <span className="dp-bi-kpi-val">34.6%</span>
                  <span className="dp-bi-kpi-diff pos">▲ 1.4% vs last mo</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Net Profit</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.netProfit)}</span>
                  <span className="dp-bi-kpi-diff pos">▲ 4.2% vs last mo</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Dues Receivable</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.pendingReceivables)}</span>
                  <span className="dp-bi-kpi-diff neg">🚨 3 buyers overdue</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Health Score</span>
                  <span className="dp-bi-kpi-val text-indigo-400">{stats.healthScore}/100</span>
                  <span className="dp-bi-kpi-diff pos">▲ Strong Liquidity</span>
                </div>
              </>
            )}
            {selectedReport === 'sales' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Avg Invoice Value</span>
                  <span className="dp-bi-kpi-val">₹482.00</span>
                  <span className="dp-bi-kpi-diff pos">▲ Stable ticket size</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Invoice Count</span>
                  <span className="dp-bi-kpi-val">384 bills</span>
                  <span className="dp-bi-kpi-diff pos">▲ 14% volume growth</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Highest Sale</span>
                  <span className="dp-bi-kpi-val">₹14,500</span>
                  <span className="dp-bi-kpi-diff">Singla Traders</span>
                </div>
              </>
            )}
            {selectedReport === 'inventory' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Total Stock Value</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.inventoryValue)}</span>
                  <span className="dp-bi-kpi-diff">Cost Valuation</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Low Stock items</span>
                  <span className="dp-bi-kpi-val text-amber-500">3 SKU</span>
                  <span className="dp-bi-kpi-diff neg">⚠️ Reorder needed</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Out of Stock</span>
                  <span className="dp-bi-kpi-val text-red-500">1 SKU</span>
                  <span className="dp-bi-kpi-diff neg">🚨 Lost sales warning</span>
                </div>
              </>
            )}
            {selectedReport === 'ai_insights' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Cash Flow Forecast</span>
                  <span className="dp-bi-kpi-val text-emerald-400">+₹48,000</span>
                  <span className="dp-bi-kpi-diff pos">▲ 92% accuracy index</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Profit Leakages</span>
                  <span className="dp-bi-kpi-val text-red-400">₹2,800</span>
                  <span className="dp-bi-kpi-diff neg">🚨 Excess dead stock</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">Growth Prediction</span>
                  <span className="dp-bi-kpi-val text-indigo-400">+12% YoY</span>
                  <span className="dp-bi-kpi-diff pos">Demand rising</span>
                </div>
              </>
            )}
          </div>

          {/* 🌟 Redesigned Premium Executive Journals */}
          {selectedReport === 'overview' && (
            <div className="dp-executive-journals-section" style={{ marginBottom: '24px' }}>
              <h4 className="dp-journal-section-title" style={{ fontFamily: 'Outfit, sans-serif', fontSize: '15px', fontWeight: '700', color: 'white', marginBottom: '14px' }}>Premium Business Journals</h4>
              <div className="dp-journals-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                
                {/* Journal 1 */}
                <div className="dp-journal-card" style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', transition: 'all 0.2s ease' }}>
                  <span className="dp-journal-tag" style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--dp-muted)', fontWeight: '700' }}>Daily Ledger</span>
                  <strong className="dp-journal-title" style={{ fontSize: '13px', color: 'white' }}>Daily Snapshot 📄</strong>
                  <p className="dp-journal-desc" style={{ fontSize: '11px', color: 'var(--dp-muted)', margin: 0, lineHeight: '1.4' }}>Today's transactions summary, sales margins, and cash drawer audits.</p>
                  <div className="dp-journal-actions" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button type="button" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--dp-border)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => window.open(dailyReportUrl, '_blank')}>Preview</button>
                    <a href={dailyReportUrl} download="VyaparBuddy_Daily_Snapshot.html" style={{ background: 'var(--dp-accent)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', textDecoration: 'none', textAlign: 'center', fontWeight: '600' }}>Download</a>
                    <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--dp-muted)', fontSize: '10px', cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(window.location.origin + dailyReportUrl); alert('Share link copied to clipboard!'); }}>Share</button>
                  </div>
                </div>

                {/* Journal 2 */}
                <div className="dp-journal-card" style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', transition: 'all 0.2s ease' }}>
                  <span className="dp-journal-tag" style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--dp-muted)', fontWeight: '700' }}>Weekly Audit</span>
                  <strong className="dp-journal-title" style={{ fontSize: '13px', color: 'white' }}>Weekly Analysis 📈</strong>
                  <p className="dp-journal-desc" style={{ fontSize: '11px', color: 'var(--dp-muted)', margin: 0, lineHeight: '1.4' }}>Weekly revenue totals, customer accounts overdue balance checklists.</p>
                  <div className="dp-journal-actions" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button type="button" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--dp-border)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => window.open(weeklyReportUrl, '_blank')}>Preview</button>
                    <a href={weeklyReportUrl} download="VyaparBuddy_Weekly_Analysis.html" style={{ background: 'var(--dp-accent)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', textDecoration: 'none', textAlign: 'center', fontWeight: '600' }}>Download</a>
                    <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--dp-muted)', fontSize: '10px', cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(window.location.origin + weeklyReportUrl); alert('Share link copied to clipboard!'); }}>Share</button>
                  </div>
                </div>

                {/* Journal 3 */}
                <div className="dp-journal-card" style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', transition: 'all 0.2s ease' }}>
                  <span className="dp-journal-tag" style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--dp-muted)', fontWeight: '700' }}>Monthly Growth</span>
                  <strong className="dp-journal-title" style={{ fontSize: '13px', color: 'white' }}>Monthly Statement 📊</strong>
                  <p className="dp-journal-desc" style={{ fontSize: '11px', color: 'var(--dp-muted)', margin: 0, lineHeight: '1.4' }}>FMCG category sales distribution splits, net profit forecasts.</p>
                  <div className="dp-journal-actions" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button type="button" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--dp-border)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => window.open(monthlyReportUrl, '_blank')}>Preview</button>
                    <a href={monthlyReportUrl} download="VyaparBuddy_Monthly_Growth.html" style={{ background: 'var(--dp-accent)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', textDecoration: 'none', textAlign: 'center', fontWeight: '600' }}>Download</a>
                    <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--dp-muted)', fontSize: '10px', cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(window.location.origin + monthlyReportUrl); alert('Share link copied to clipboard!'); }}>Share</button>
                  </div>
                </div>

                {/* Journal 4 */}
                <div className="dp-journal-card" style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', transition: 'all 0.2s ease' }}>
                  <span className="dp-journal-tag" style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--dp-muted)', fontWeight: '700' }}>Quarterly Balance</span>
                  <strong className="dp-journal-title" style={{ fontSize: '13px', color: 'white' }}>Quarterly Audit 🏛️</strong>
                  <p className="dp-journal-desc" style={{ fontSize: '11px', color: 'var(--dp-muted)', margin: 0, lineHeight: '1.4' }}>GST registration parameters, digital payments vs cash draw comparison.</p>
                  <div className="dp-journal-actions" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button type="button" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--dp-border)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }} onClick={() => window.open(monthlyReportUrl, '_blank')}>Preview</button>
                    <a href={monthlyReportUrl} download="VyaparBuddy_Quarterly_Audit.html" style={{ background: 'var(--dp-accent)', color: 'white', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', textDecoration: 'none', textAlign: 'center', fontWeight: '600' }}>Download</a>
                    <button type="button" style={{ background: 'transparent', border: 'none', color: 'var(--dp-muted)', fontSize: '10px', cursor: 'pointer' }} onClick={() => { navigator.clipboard.writeText(window.location.origin + monthlyReportUrl); alert('Share link copied to clipboard!'); }}>Share</button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* 🌟 2. Interactive Charts Panel */}
          <div className="dp-bi-charts">
            {/* Sales vs Purchases Trends (Overview/Sales/Purchases/Cashflow) */}
            {['overview', 'sales', 'purchases', 'cashflow'].includes(selectedReport) && (
              <div className="dp-bi-chart-card flex-2">
                <h4>Weekly Sales, Purchases & Net Trends</h4>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#141828', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 12, marginTop: 10 }} />
                      <Area type="monotone" dataKey="Sales" stroke="#8B5CF6" fillOpacity={1} fill="url(#colorSales)" strokeWidth={2} />
                      <Area type="monotone" dataKey="Purchases" stroke="#3B82F6" fillOpacity={1} fill="url(#colorPurchases)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Distribution Pie Charts (Overview/Sales/Expenses/Payments) */}
            {['overview', 'sales', 'expenses', 'payments'].includes(selectedReport) && (
              <div className="dp-bi-chart-card flex-1">
                <h4>
                  {selectedReport === 'expenses' ? 'Expense Category Split' : 
                   selectedReport === 'payments' ? 'Payment Method Split' : 'Sales Category Split'}
                </h4>
                <div className="flex justify-center items-center" style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={selectedReport === 'expenses' ? expenseCategories : 
                              selectedReport === 'payments' ? paymentModes : categorySales}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {(selectedReport === 'expenses' ? expenseCategories : 
                          selectedReport === 'payments' ? paymentModes : categorySales).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#141828', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 8 }} />
                      <Legend layout="horizontal" align="center" verticalAlign="bottom" iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Product Performance Bar Chart (Products/Inventory) */}
            {['products', 'inventory', 'ai_insights'].includes(selectedReport) && (
              <div className="dp-bi-chart-card w-full">
                <h4>Product Valuation & Stock levels</h4>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={products} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="product_name" stroke="#94A3B8" fontSize={10} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#141828', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="stock_quantity" name="Stock Qty" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="selling_price" name="Selling Price (₹)" fill="#06D6A0" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* 🌟 3. Search & Interactive Data Table */}
          <div className="dp-bi-table-card">
            <div className="dp-bi-table-header">
              <h4>{reportTitle} Records</h4>
              
              {/* Table search bar */}
              <div className="dp-bi-table-search">
                <span>🔍</span>
                <input
                  type="text"
                  placeholder="Search in these records..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            <div className="dp-bi-table-wrapper">
              <table className="dp-bi-table">
                <thead>
                  <tr>
                    <th>
                      {selectedReport === 'inventory' ? 'Product Name' :
                       selectedReport === 'customers' ? 'Customer Name' :
                       selectedReport === 'suppliers' ? 'Supplier Name' : 'Item Description'}
                    </th>
                    <th>
                      {selectedReport === 'inventory' ? 'SKU' :
                       selectedReport === 'customers' ? 'Mobile' :
                       selectedReport === 'suppliers' ? 'Contact Mobile' : 'Amount'}
                    </th>
                    <th>
                      {selectedReport === 'inventory' ? 'Category' :
                       selectedReport === 'customers' ? 'Email Address' :
                       selectedReport === 'suppliers' ? 'Details' : 'Details'}
                    </th>
                    <th>
                      {selectedReport === 'inventory' ? 'Stock Quantity' :
                       selectedReport === 'customers' ? 'Outstanding Dues' :
                       selectedReport === 'suppliers' ? 'Outstanding Payable' : 'Metrics'}
                    </th>
                    <th>
                      {selectedReport === 'inventory' ? 'Cost Price' :
                       selectedReport === 'customers' ? 'Lifetime Value' : 'Type'}
                    </th>
                    <th>
                      {selectedReport === 'inventory' ? 'Selling Price' :
                       selectedReport === 'customers' ? 'Status' : 'Status'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-6 text-slate-500">
                        No matching records found.
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((row, idx) => (
                      <tr key={idx}>
                        <td><strong>{row.col1}</strong></td>
                        <td>{row.col2}</td>
                        <td>{row.col3}</td>
                        <td><span className="font-semibold">{row.col4}</span></td>
                        <td>{row.col5}</td>
                        <td>
                          <span className={`dp-table-badge ${row.col6?.includes('Low') || row.col6?.includes('Payable') || row.col6?.includes('Pending') || row.col6?.includes('High') ? 'dp-table-badge--warn' : 'dp-table-badge--good'}`}>
                            {row.col6}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="dp-table-pagination">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className="ob-btn ob-btn--ghost dp-pg-btn"
                >
                  ◀ Previous
                </button>
                <span className="dp-pg-info">Page {currentPage} of {totalPages}</span>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="ob-btn ob-btn--ghost dp-pg-btn"
                >
                  Next ▶
                </button>
              </div>
            )}
          </div>

        </main>
      </div>
    </div>
  );
}

function formatINR(n) {
  return '₹' + (n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
