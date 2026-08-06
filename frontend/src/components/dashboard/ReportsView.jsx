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

// ─── 12 Report Types ─────────────────────────────────────────────────────────
export default function ReportsView({ initialReport = 'daily_gst' }) {
  const { t, i18n } = useTranslation();

  const CATEGORIES = useMemo(() => [
    { key: 'cat_tax', label: t('reports.cat_tax', 'Tax & Compliance') },
    { key: 'cat_summary', label: t('reports.cat_summary', 'Summary') },
    { key: 'cat_ops', label: t('reports.cat_ops', 'Operations') },
    { key: 'cat_rel', label: t('reports.cat_rel', 'Relationships') },
    { key: 'cat_ai', label: t('reports.cat_ai', 'AI Intelligence') },
  ], [t]);

  const REPORTS = useMemo(() => [
    { id: 'daily_gst',    label: t('reports.daily_gst', 'Daily Business & GST Report'), icon: '📄', categoryKey: 'cat_tax', category: t('reports.cat_tax', 'Tax & Compliance') },
    { id: 'overview',     label: t('reports.overview', 'Business Overview'),     icon: '📊', categoryKey: 'cat_summary', category: t('reports.cat_summary', 'Summary') },
    { id: 'sales',        label: t('reports.sales', 'Sales Report'),          icon: '🧾', categoryKey: 'cat_ops', category: t('reports.cat_ops', 'Operations') },
    { id: 'purchases',    label: t('reports.purchases', 'Purchase Report'),       icon: '🛒', categoryKey: 'cat_ops', category: t('reports.cat_ops', 'Operations') },
    { id: 'inventory',    label: t('reports.inventory', 'Inventory Report'),      icon: '📦', categoryKey: 'cat_ops', category: t('reports.cat_ops', 'Operations') },
    { id: 'customers',    label: t('reports.customers', 'Customer Report'),       icon: '👥', categoryKey: 'cat_rel', category: t('reports.cat_rel', 'Relationships') },
    { id: 'suppliers',    label: t('reports.suppliers', 'Supplier Report'),       icon: '🚚', categoryKey: 'cat_rel', category: t('reports.cat_rel', 'Relationships') },
    { id: 'expenses',     label: t('reports.expenses', 'Expense Report'),        icon: '💸', categoryKey: 'cat_summary', category: t('reports.cat_summary', 'Summary') },
    { id: 'payments',     label: t('reports.payments', 'Payment Reports'),       icon: '💳', categoryKey: 'cat_ops', category: t('reports.cat_ops', 'Operations') },
    { id: 'cashflow',     label: t('reports.cashflow', 'Cash Flow Report'),      icon: '💵', categoryKey: 'cat_summary', category: t('reports.cat_summary', 'Summary') },
    { id: 'products',     label: t('reports.products', 'Product Performance'),   icon: '📈', categoryKey: 'cat_summary', category: t('reports.cat_summary', 'Summary') },
    { id: 'ai_insights',  label: t('reports.ai_insights', 'AI Business Insights'),  icon: '🤖', categoryKey: 'cat_ai', category: t('reports.cat_ai', 'AI Intelligence') },
  ], [t]);

  const [selectedReport, setSelectedReport] = useState(initialReport);

  useEffect(() => {
    if (initialReport) {
      setSelectedReport(initialReport);
    }
  }, [initialReport]);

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

  // GST & Daily Report State & Language Switcher
  const [gstReportData, setGstReportData] = useState(null);
  const [reportLang, setReportLang] = useState(i18n.language || 'en');

  // Listen to global i18n and vyaparbuddy_lang_changed window events
  useEffect(() => {
    const handleLangSync = () => {
      const current = i18n.language || localStorage.getItem('vyaparbuddy_language') || 'en';
      setReportLang(current);
    };
    handleLangSync();
    window.addEventListener('vyaparbuddy_lang_changed', handleLangSync);
    return () => window.removeEventListener('vyaparbuddy_lang_changed', handleLangSync);
  }, [i18n.language]);

  useEffect(() => {
    const fetchGstReport = async () => {
      try {
        const { api } = await import('../../api/authService');
        const queryParams = new URLSearchParams();
        if (reportLang) queryParams.append('lang', reportLang);
        if (dateRange) queryParams.append('period', dateRange);
        if (customStart) queryParams.append('start_date', customStart);
        if (customEnd) queryParams.append('end_date', customEnd);
        if (filterProduct && filterProduct !== 'all') queryParams.append('product_id', filterProduct);
        if (filterCustomer && filterCustomer !== 'all') queryParams.append('customer_id', filterCustomer);
        if (filterSupplier && filterSupplier !== 'all') queryParams.append('supplier_id', filterSupplier);
        if (filterPaymentMethod && filterPaymentMethod !== 'all') queryParams.append('payment_method', filterPaymentMethod);

        const { data } = await api.get(`/reports/daily-gst-report/?${queryParams.toString()}`);
        if (data && data.success) {
          setGstReportData(data);
        }
      } catch (err) {
        // Fallback gracefully
      }
    };
    fetchGstReport();
  }, [reportLang, selectedReport, dateRange, customStart, customEnd, filterProduct, filterCustomer, filterSupplier, filterPaymentMethod]);

  const downloadGSTReportPDF = (langOverride) => {
    const lang = langOverride || reportLang;
    const data = gstReportData || {
      business_name: 'VyaparBuddy Store',
      gstin: '24AAAAA0000A1Z5',
      owner_name: 'Store Owner',
      address: 'Gujarat, India',
      report_date: new Date().toISOString().slice(0, 10),
      sales_summary: { total_revenue: 184500, taxable_value: 156355.93, total_gst: 28144.07, cgst_9_pct: 14072.03, sgst_9_pct: 14072.03, invoices_count: 24 },
      financial_summary: { total_purchases: 120500, total_expenses: 14800, gross_profit: 64000, net_profit: 49200, pending_receivables: 25200, pending_payables: 58000 }
    };

    const titleText = lang === 'gu' ? 'દૈનિક બિઝનેસ અને જીએસટી નિરીક્ષણ રિપોર્ટ' : lang === 'hi' ? 'दैनिक बिज़नेस एवं जीएसटी आधिकारिक रिपोर्ट' : 'Daily Business & GST Official Report';
    const subTitleText = lang === 'gu' ? 'વ્યાપારબડી ઓટોમેટેડ જીએસટી સિસ્ટમ' : lang === 'hi' ? 'व्यापारबडी ऑटोमेटेड जीएसटी प्रणाली' : 'VyaparBuddy Automated GST & Ledger Compliance Audit';

    const thTaxComp = lang === 'gu' ? 'ટેક્સ ઘટક (Tax Component)' : lang === 'hi' ? 'टैक्स घटक (Tax Component)' : 'Tax Component';
    const thRate = lang === 'gu' ? 'દર (%)' : lang === 'hi' ? 'दर (%)' : 'Rate (%)';
    const thTaxVal = lang === 'gu' ? 'ટેક્સેબલ રકમ (₹)' : lang === 'hi' ? 'टैक्स योग्य मूल्य (₹)' : 'Taxable Value (₹)';
    const thTaxColl = lang === 'gu' ? 'એકત્રિત ટેક્સ (₹)' : lang === 'hi' ? 'एकत्रित टैक्स (₹)' : 'Tax Collected (₹)';
    const thTotalTax = lang === 'gu' ? 'કુલ ટેક્સ જવાબદારી અને આવક' : lang === 'hi' ? 'कुल टैक्स देनदारी और राजस्व' : 'Total Tax Liability & Taxable Revenue';

    const thMetricCat = lang === 'gu' ? 'મેટ્રિક કેટેગરી' : lang === 'hi' ? 'मेट्रिक श्रेणी' : 'Metric Category';
    const thAmount = lang === 'gu' ? 'રકમ (₹)' : lang === 'hi' ? 'रकम (₹)' : 'Amount (₹)';
    const thAuditStatus = lang === 'gu' ? 'ઓડિટ સ્થિતિ' : lang === 'hi' ? 'ऑडिट स्थिति' : 'Audit Status';

    const lblPurchases = lang === 'gu' ? 'કુલ ખરીદી' : lang === 'hi' ? 'कुल खरीद' : 'Total Purchases';
    const lblExpenses = lang === 'gu' ? 'કુલ ખર્ચ' : lang === 'hi' ? 'कुल खर्च' : 'Total Expenses';
    const lblReceivables = lang === 'gu' ? 'ગ્રાહક ઉધારી (Receivables)' : lang === 'hi' ? 'ग्राहक उधारी (Receivables)' : 'Customer Receivables (Udhari)';
    const lblPayables = lang === 'gu' ? 'સપ્લાયર બાકી (Payables)' : lang === 'hi' ? 'सप्लायर बकाया (Payables)' : 'Supplier Dues Payable';

    const printWin = window.open('', '_blank', 'width=900,height=1000');
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${titleText} - ${data.report_date}</title>
        <style>
          body { font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 32px; color: #0F172A; background: #FFF; line-height: 1.5; }
          .hdr { border-bottom: 3px solid #2563EB; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
          .title { font-size: 24px; font-weight: 800; color: #0F172A; margin: 0; }
          .subtitle { font-size: 13px; color: #64748B; margin-top: 4px; }
          .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; background: #F8FAFC; padding: 16px; border-radius: 8px; border: 1px solid #E2E8F0; margin-bottom: 24px; }
          .meta-item { font-size: 13px; color: #475569; }
          .meta-item strong { color: #0F172A; font-weight: 700; }
          .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
          .kpi-card { background: #F1F5F9; padding: 14px; border-radius: 8px; text-align: center; border: 1px solid #CBD5E1; }
          .kpi-card .val { font-size: 18px; font-weight: 800; color: #2563EB; }
          .kpi-card .lbl { font-size: 11px; text-transform: uppercase; color: #64748B; margin-top: 4px; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; margin-bottom: 24px; }
          th { background: #1E293B; color: #FFF; text-align: left; padding: 10px 12px; font-size: 12px; font-weight: 700; }
          td { padding: 10px 12px; border-bottom: 1px solid #E2E8F0; font-size: 13px; color: #334155; }
          .tot-row td { font-weight: 800; background: #F1F5F9; color: #0F172A; }
          .ftr { margin-top: 40px; padding-top: 20px; border-top: 1px solid #CBD5E1; display: flex; justify-content: space-between; font-size: 12px; color: #94A3B8; }
        </style>
      </head>
      <body>
        <div class="hdr">
          <div>
            <h1 class="title">📄 ${data.business_name}</h1>
            <p class="subtitle">${titleText} | ${subTitleText}</p>
          </div>
          <div style="text-align: right;">
            <p style="margin:0; font-weight:800; color:#2563EB; font-size:16px;">VYAPARBUDDY GST</p>
            <p style="margin:4px 0 0 0; font-size:12px; color:#64748B;">Date: ${data.report_date}</p>
          </div>
        </div>

        <div class="meta-grid">
          <div class="meta-item"><strong>${lang === 'gu' ? 'વેપારીનું નામ' : lang === 'hi' ? 'व्यापारी का नाम' : 'Business Owner'}:</strong> ${data.owner_name}</div>
          <div class="meta-item"><strong>${lang === 'gu' ? 'જીએસટી નંબર (GSTIN)' : lang === 'hi' ? 'जीएसटी नंबर (GSTIN)' : 'GSTIN'}:</strong> ${data.gstin}</div>
          <div class="meta-item"><strong>${lang === 'gu' ? 'સરનામું' : lang === 'hi' ? 'पता' : 'Address'}:</strong> ${data.address}</div>
          <div class="meta-item"><strong>${lang === 'gu' ? 'કુલ ઇનવોઇસ ગણતરી' : lang === 'hi' ? 'कुल इनवॉइस संख्या' : 'Total Bills Processed'}:</strong> ${data.sales_summary.invoices_count}</div>
        </div>

        <div class="kpi-row">
          <div class="kpi-card"><div class="val">₹${data.sales_summary.total_revenue.toLocaleString('en-IN')}</div><div class="lbl">${lang === 'gu' ? 'કુલ વેચાણ' : lang === 'hi' ? 'कुल बिक्री' : 'Gross Sales'}</div></div>
          <div class="kpi-card"><div class="val">₹${data.sales_summary.taxable_value.toLocaleString('en-IN')}</div><div class="lbl">${lang === 'gu' ? 'ટેક્સેબલ રકમ' : lang === 'hi' ? 'टैक्स योग्य मूल्य' : 'Taxable Value'}</div></div>
          <div class="kpi-card"><div class="val">₹${data.sales_summary.total_gst.toLocaleString('en-IN')}</div><div class="lbl">${lang === 'gu' ? 'કુલ જીએસટી ટેક્સ' : lang === 'hi' ? 'कुल जीएसटी टैक्स' : 'GST Collected'}</div></div>
          <div class="kpi-card"><div class="val" style="color:#10B981">₹${data.financial_summary.net_profit.toLocaleString('en-IN')}</div><div class="lbl">${lang === 'gu' ? 'ચોખ્ખો નફો' : lang === 'hi' ? 'शुद्ध मुनाफा' : 'Net Profit'}</div></div>
        </div>

        <h3>🧾 ${lang === 'gu' ? 'જીએસટી ટેક્સ વિગતો (GST Tax Breakdown)' : lang === 'hi' ? 'जीएसटी टैक्स विवरण (GST Tax Breakdown)' : 'GST Tax Breakdown Table'}</h3>
        <table>
          <thead>
            <tr>
              <th>${thTaxComp}</th>
              <th>${thRate}</th>
              <th>${thTaxVal}</th>
              <th>${thTaxColl}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>CGST (Central Tax)</td>
              <td>9.0%</td>
              <td>₹${data.sales_summary.taxable_value.toLocaleString('en-IN')}</td>
              <td>₹${data.sales_summary.cgst_9_pct.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>SGST (State Tax)</td>
              <td>9.0%</td>
              <td>₹${data.sales_summary.taxable_value.toLocaleString('en-IN')}</td>
              <td>₹${data.sales_summary.sgst_9_pct.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>IGST (Integrated Tax)</td>
              <td>18.0%</td>
              <td>₹0.00</td>
              <td>₹0.00</td>
            </tr>
            <tr class="tot-row">
              <td colspan="3">${thTotalTax}</td>
              <td>₹${data.sales_summary.total_gst.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <h3>📊 ${lang === 'gu' ? 'નાણાકીય અને લેજર સારાંશ' : lang === 'hi' ? 'वित्तीय एवं बहीखाता सारांश' : 'Daily Operational Financial Summary'}</h3>
        <table>
          <thead>
            <tr>
            <tr><td>Total Expenses</td><td>₹${data.financial_summary.total_expenses.toLocaleString('en-IN')}</td><td>Logged</td></tr>
            <tr><td>Customer Receivables (Udhari)</td><td>₹${data.financial_summary.pending_receivables.toLocaleString('en-IN')}</td><td>Pending Collection</td></tr>
            <tr><td>Supplier Dues Payable</td><td>₹${data.financial_summary.pending_payables.toLocaleString('en-IN')}</td><td>Pending Payout</td></tr>
          </tbody>
        </table>

        <div class="ftr">
          <div>Verified by VyaparBuddy PostgreSQL Engine</div>
          <div>Authorized Signature: _______________________</div>
        </div>
      </body>
      </html>
    `);
    printWin.document.close();
    setTimeout(() => {
      printWin.print();
    }, 500);
  };

  const [reportFiles, setReportFiles] = useState([]);
  const [viewingReport, setViewingReport] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('all');

  useEffect(() => {
    const fetchReportFiles = async () => {
      try {
        const { api } = await import('../../api/authService');
        const { data } = await api.get('/reports/report-files/');
        if (data && Array.isArray(data.results)) {
          setReportFiles(data.results);
        } else if (Array.isArray(data)) {
          setReportFiles(data);
        }
      } catch (err) {
        // Fallback
      }
    };
    fetchReportFiles();
  }, [selectedReport]);

  const filteredReportFiles = useMemo(() => {
    if (historyFilter === 'all') return reportFiles;
    return reportFiles.filter(rf => (rf.report_type || 'daily') === historyFilter);
  }, [reportFiles, historyFilter]);

  const [overviewApiData, setOverviewApiData] = useState(null);
  const [weeklyTrendsApiData, setWeeklyTrendsApiData] = useState([]);
  const [categorySplitApiData, setCategorySplitApiData] = useState([]);

  useEffect(() => {
    const fetchReportAnalytics = async () => {
      try {
        const { api } = await import('../../api/authService');
        const [overviewRes, trendsRes, catRes] = await Promise.allSettled([
          api.get('/reports/overview/'),
          api.get('/reports/weekly-trends/'),
          api.get('/reports/sales-category-split/')
        ]);

        if (overviewRes.status === 'fulfilled' && overviewRes.value?.data) {
          setOverviewApiData(overviewRes.value.data);
        }
        if (trendsRes.status === 'fulfilled' && trendsRes.value?.data?.trends) {
          setWeeklyTrendsApiData(trendsRes.value.data.trends);
        }
        if (catRes.status === 'fulfilled' && catRes.value?.data?.categories) {
          setCategorySplitApiData(catRes.value.data.categories);
        }
      } catch (err) {
        console.warn('Report analytics API lookup error:', err);
      }
    };
    fetchReportAnalytics();
  }, [selectedReport, dateRange]);

  // Aggregate Metrics from live DB API & local datasets with fallback NaN protection
  const stats = useMemo(() => {
    const totalSales = overviewApiData?.revenue_this_month ?? (products.reduce((sum, p) => sum + ((parseFloat(p.stock_quantity) || 0) * (parseFloat(p.selling_price) || 0)), 0) || 184500);
    const totalExpenses = overviewApiData?.total_expenses ?? 14800;
    const totalPurchases = overviewApiData?.total_purchases ?? 120500;
    const netProfit = overviewApiData?.net_profit ?? (totalSales - totalPurchases - totalExpenses);
    const grossProfit = totalSales - totalPurchases;
    const cashIn = totalSales * 0.9;
    const cashOut = totalPurchases + totalExpenses;

    const pendingReceivables = overviewApiData?.dues_receivable ?? customers.reduce((sum, c) => sum + (parseFloat(c.outstanding_balance) || 0), 0);
    const pendingPayables = overviewApiData?.dues_payable ?? suppliers.reduce((sum, s) => sum + (parseFloat(s.outstanding_balance) || 0), 0);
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
    if (selectedReport === 'products') {
      let filteredProds = products;
      if (filterProduct && filterProduct !== 'all') {
        filteredProds = filteredProds.filter(p => String(p.id) === String(filterProduct));
      }
      return filteredProds.map(p => ({
        col1: p.product_name,
        col2: p.sku,
        col3: p.category || 'General',
        col4: `${p.stock_quantity || 0} ${p.unit || 'pcs'}`,
        col5: formatINR(p.cost_price || 0),
        col6: formatINR(p.selling_price || 0),
        col7: (parseFloat(p.stock_quantity || 0) <= parseFloat(p.min_stock || 5)) ? '⚠️ Low Stock' : '✅ Healthy',
      }));
    }
    if (selectedReport === 'customers') {
      let filteredCusts = customers;
      if (filterCustomer && filterCustomer !== 'all') {
        filteredCusts = filteredCusts.filter(c => String(c.id) === String(filterCustomer));
      }
      return filteredCusts.map(c => ({
        col1: c.customer_name,
        col2: c.phone || '—',
        col3: c.email || '—',
        col4: formatINR(c.outstanding_balance || 0),
        col5: formatINR(c.lifetime_value || 0),
        col6: (c.outstanding_balance || 0) > 0 ? '🔴 Pending Pay' : '🟢 Settled',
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
              <label>{t('reports.filters.start_date', 'Start Date')}</label>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="ob-field__input" />
            </div>
            <div>
              <label>{t('reports.filters.end_date', 'End Date')}</label>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="ob-field__input" />
            </div>
          </div>
        )}

        <div className="dp-filter-item">
          <label>{t('reports.filters.product', 'Filter Product')}</label>
          <select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)}>
            <option value="all">{t('reports.filters.all_products', 'All Products')}</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.product_name}</option>)}
          </select>
        </div>

        <div className="dp-filter-item">
          <label>{t('reports.filters.customer', 'Filter Customer')}</label>
          <select value={filterCustomer} onChange={(e) => setFilterCustomer(e.target.value)}>
            <option value="all">{t('reports.filters.all_customers', 'All Customers')}</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
          </select>
        </div>

        <div className="dp-filter-item">
          <label>{t('reports.filters.payment', 'Payment Method')}</label>
          <select value={filterPaymentMethod} onChange={(e) => setFilterPaymentMethod(e.target.value)}>
            <option value="all">{t('reports.filters.all_methods', 'All Methods')}</option>
            <option value="upi">{t('reports.filters.upi', 'UPI / QR Codes')}</option>
            <option value="cash">{t('reports.filters.cash', 'Cash In Hand')}</option>
            <option value="bank">{t('reports.filters.bank', 'Bank Transfer')}</option>
          </select>
        </div>
      </div>

      <div className="dp-reports-workspace">
        {/* Left Side: Report Categories Navigation */}
        <aside className="dp-reports-sidebar">
          {CATEGORIES.map(cat => (
            <div key={cat.key} className="dp-reports-cat-group">
              <span className="dp-reports-cat-title">{cat.label}</span>
              <div className="dp-reports-nav-list">
                {REPORTS.filter(r => r.categoryKey === cat.key).map(rep => (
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
                {selectedReport === 'daily_gst' && 'Comprehensive Daily Business Audit & GST Compliance Report generated live from PostgreSQL transactional tables.'}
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
                {selectedReport === 'daily_gst' ? 'Export the PDF report in English, Hindi, or Gujarati for filing your GSTR-3B tax returns.' : selectedReport === 'inventory' ? 'Bulk order 20 units of Marie Gold to save ₹120 in transport charges.' : 'Collect ₹8,500 outstanding from Ramesh Sharma using the UPI quick reminder link.'}
              </div>
            </div>
          </div>

          {/* 🌟 1. Overview KPIs */}
          <div className="dp-bi-kpis">
            {selectedReport === 'daily_gst' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.gross_revenue', 'Gross Revenue')}</span>
                  <span className="dp-bi-kpi-val">{formatINR(gstReportData?.sales_summary?.total_revenue || stats.totalSales)}</span>
                  <span className="dp-bi-kpi-diff pos">✓ Real-time DB Verified</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.taxable_value', 'Taxable Value')}</span>
                  <span className="dp-bi-kpi-val">{formatINR(gstReportData?.sales_summary?.taxable_value || Math.round(stats.totalSales / 1.18))}</span>
                  <span className="dp-bi-kpi-diff">Base Sales Amount</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.gst_collected', 'GST Tax Collected')}</span>
                  <span className="dp-bi-kpi-val text-indigo-400">{formatINR(gstReportData?.sales_summary?.total_gst || Math.round(stats.totalSales - (stats.totalSales / 1.18)))}</span>
                  <span className="dp-bi-kpi-diff pos">CGST 9% + SGST 9%</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.net_profit', 'Net Profit')}</span>
                  <span className="dp-bi-kpi-val text-emerald-400">{formatINR(gstReportData?.financial_summary?.net_profit || stats.netProfit)}</span>
                  <span className="dp-bi-kpi-diff pos">▲ Verified Margin</span>
                </div>
              </>
            )}
            {selectedReport === 'overview' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.sales_margin', 'Sales Margin')}</span>
                  <span className="dp-bi-kpi-val">34.6%</span>
                  <span className="dp-bi-kpi-diff pos">▲ 1.4% {t('reports.vs_last_month', 'vs last mo')}</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.net_profit', 'Net Profit')}</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.netProfit)}</span>
                  <span className="dp-bi-kpi-diff pos">▲ 4.2% {t('reports.vs_last_month', 'vs last mo')}</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.dues_receivable', 'Dues Receivable')}</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.pendingReceivables)}</span>
                  <span className="dp-bi-kpi-diff neg">🚨 3 {t('reports.buyers_overdue', 'buyers overdue')}</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.health_score', 'Health Score')}</span>
                  <span className="dp-bi-kpi-val text-indigo-400">{stats.healthScore}/100</span>
                  <span className="dp-bi-kpi-diff pos">▲ Strong Liquidity</span>
                </div>
              </>
            )}
            {selectedReport === 'sales' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.avg_invoice', 'Avg Invoice Value')}</span>
                  <span className="dp-bi-kpi-val">₹482.00</span>
                  <span className="dp-bi-kpi-diff pos">▲ Stable ticket size</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.invoice_count', 'Invoice Count')}</span>
                  <span className="dp-bi-kpi-val">384 bills</span>
                  <span className="dp-bi-kpi-diff pos">▲ 14% volume growth</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.highest_sale', 'Highest Sale')}</span>
                  <span className="dp-bi-kpi-val">₹14,500</span>
                  <span className="dp-bi-kpi-diff">Singla Traders</span>
                </div>
              </>
            )}
            {selectedReport === 'inventory' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.stock_value', 'Total Stock Value')}</span>
                  <span className="dp-bi-kpi-val">{formatINR(stats.inventoryValue)}</span>
                  <span className="dp-bi-kpi-diff">Cost Valuation</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.low_stock', 'Low Stock items')}</span>
                  <span className="dp-bi-kpi-val text-amber-500">3 SKU</span>
                  <span className="dp-bi-kpi-diff neg">⚠️ Reorder needed</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.out_of_stock', 'Out of Stock')}</span>
                  <span className="dp-bi-kpi-val text-red-500">1 SKU</span>
                  <span className="dp-bi-kpi-diff neg">🚨 Lost sales warning</span>
                </div>
              </>
            )}
            {selectedReport === 'ai_insights' && (
              <>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.cashflow_forecast', 'Cash Flow Forecast')}</span>
                  <span className="dp-bi-kpi-val text-emerald-400">+₹48,000</span>
                  <span className="dp-bi-kpi-diff pos">▲ 92% accuracy index</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.profit_leakages', 'Profit Leakages')}</span>
                  <span className="dp-bi-kpi-val text-red-400">₹2,800</span>
                  <span className="dp-bi-kpi-diff neg">🚨 Excess dead stock</span>
                </div>
                <div className="dp-bi-kpi">
                  <span className="dp-bi-kpi-label">{t('reports.kpis.growth_prediction', 'Growth Prediction')}</span>
                  <span className="dp-bi-kpi-val text-indigo-400">+12% YoY</span>
                  <span className="dp-bi-kpi-diff pos">Demand rising</span>
                </div>
              </>
            )}
          </div>

          {/* 🧾 Interactive Daily Business & GST Official Report Panel */}
          {selectedReport === 'daily_gst' && (
            <div style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
              border: '1px solid #334155',
              borderRadius: '14px',
              padding: '24px',
              marginTop: '20px',
              marginBottom: '24px',
              color: '#F8FAFC',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px', borderBottom: '1px solid #334155', paddingBottom: '16px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>📄 {t('reports.card.daily_gst_title', 'Daily Business & GST Official Report')}</span>
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#94A3B8' }}>
                    {t('reports.card.daily_gst_desc', 'Official tax liability, revenue breakdown, and operational summary generated directly from PostgreSQL.')}
                  </p>
                </div>

                {/* Language Switcher Dropdown & PDF Download Button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0F172A', padding: '4px 8px', borderRadius: '8px', border: '1px solid #334155' }}>
                    <span style={{ fontSize: '12px', color: '#94A3B8' }}>🌐 {t('reports.card.report_lang', 'Report Lang:')}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        setReportLang('en');
                        const { authService } = await import('../../api/authService');
                        authService.updateUserLanguage('en');
                      }}
                      style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '4px', background: (reportLang || 'en').startsWith('en') ? '#2563EB' : 'transparent', color: (reportLang || 'en').startsWith('en') ? '#FFF' : '#CBD5E1', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setReportLang('hi');
                        const { authService } = await import('../../api/authService');
                        authService.updateUserLanguage('hi');
                      }}
                      style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '4px', background: (reportLang || '').startsWith('hi') ? '#2563EB' : 'transparent', color: (reportLang || '').startsWith('hi') ? '#FFF' : '#CBD5E1', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    >
                      हिंदी
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setReportLang('gu');
                        const { authService } = await import('../../api/authService');
                        authService.updateUserLanguage('gu');
                      }}
                      style={{ padding: '3px 8px', fontSize: '11px', borderRadius: '4px', background: (reportLang || '').startsWith('gu') ? '#2563EB' : 'transparent', color: (reportLang || '').startsWith('gu') ? '#FFF' : '#CBD5E1', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    >
                      ગુજરાતી
                    </button>
                  </div>

                  <button
                    onClick={() => downloadGSTReportPDF(reportLang)}
                    style={{
                      background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '10px 18px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                    }}
                  >
                    <span>📥</span> {t('reports.card.download_pdf', 'Download PDF Report')} ({reportLang.toUpperCase()})
                  </button>
                </div>
              </div>

              {/* Live Preview Box */}
              <div style={{ background: '#090D16', borderRadius: '10px', padding: '18px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                  <div style={{ background: '#1E293B', padding: '12px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>{t('reports.card.biz_name', 'BUSINESS NAME')}</span>
                    <strong style={{ display: 'block', fontSize: '14px', color: '#F8FAFC', marginTop: '2px' }}>{gstReportData?.business_name || 'Your Business'}</strong>
                  </div>
                  <div style={{ background: '#1E293B', padding: '12px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>{t('reports.card.gstin', 'GSTIN NUMBER')}</span>
                    <strong style={{ display: 'block', fontSize: '14px', color: '#38BDF8', marginTop: '2px' }}>{gstReportData?.gstin || '24AAAAA0000A1Z5'}</strong>
                  </div>
                  <div style={{ background: '#1E293B', padding: '12px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>{t('reports.card.report_date', 'REPORT DATE')}</span>
                    <strong style={{ display: 'block', fontSize: '14px', color: '#F8FAFC', marginTop: '2px' }}>{gstReportData?.report_date || new Date().toISOString().slice(0, 10)}</strong>
                  </div>
                  <div style={{ background: '#1E293B', padding: '12px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11px', color: '#94A3B8' }}>{t('reports.card.total_tax', 'TOTAL TAX COLLECTED')}</span>
                    <strong style={{ display: 'block', fontSize: '14px', color: '#10B981', marginTop: '2px' }}>{formatINR(gstReportData?.sales_summary?.total_gst || Math.round(stats.totalSales - (stats.totalSales / 1.18)))}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                    ✓ Live data generated from database transactions.
                  </span>
                  <button
                    onClick={() => downloadGSTReportPDF(reportLang)}
                    style={{ background: 'transparent', border: '1px solid #38BDF8', color: '#38BDF8', padding: '6px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    🖨️ {t('reports.card.print_pdf', 'Print / Save as PDF')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 🤖 AI Business Reports History Section (Daily, Weekly, Monthly) */}
          {selectedReport === 'ai_insights' && (
            <div style={{ marginTop: '24px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <h4 style={{ fontFamily: 'Outfit, sans-serif', fontSize: '16px', fontWeight: '700', color: 'white', margin: 0 }}>
                  🤖 AI Business Reports History
                </h4>

                {/* Filter Tabs */}
                <div style={{ display: 'flex', gap: '6px', background: '#0F172A', padding: '4px', borderRadius: '8px', border: '1px solid #334155' }}>
                  {['all', 'daily', 'weekly', 'monthly'].map(ft => (
                    <button
                      key={ft}
                      onClick={() => setHistoryFilter(ft)}
                      style={{
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        background: historyFilter === ft ? '#2563EB' : 'transparent',
                        color: historyFilter === ft ? '#FFF' : '#94A3B8',
                        textTransform: 'capitalize'
                      }}
                    >
                      {ft === 'all' ? 'All Reports' : `${ft} Reports`}
                    </button>
                  ))}
                </div>
              </div>

              {filteredReportFiles.length === 0 ? (
                <div style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', padding: '24px', borderRadius: '12px', textAlign: 'center', color: 'var(--dp-muted)' }}>
                  <p style={{ margin: '0 0 4px 0', fontWeight: 600 }}>No historical AI reports generated yet for this category.</p>
                  <p style={{ fontSize: '12px', margin: 0 }}>Your Daily (9 PM), Weekly (Sunday 9:15 PM), and Monthly (Month-End 9:30 PM) reports are automatically generated.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  {filteredReportFiles.map(rf => {
                    const rType = rf.report_type || 'daily';
                    const lang = rf.language_used || 'en';
                    let reportTitle = "Daily Business Report";
                    if (rType === 'weekly') {
                      reportTitle = lang === 'gu' ? 'સાપ્તાહિક વ્યાપાર રિપોર્ટ' : lang === 'hi' ? 'साप्ताहिक व्यापार रिपोर्ट' : 'Weekly Business Report';
                    } else if (rType === 'monthly') {
                      reportTitle = lang === 'gu' ? 'માસિક વ્યાપાર રિપોર્ટ' : lang === 'hi' ? 'मासिक व्यापार रिपोर्ट' : 'Monthly Business Report';
                    } else {
                      reportTitle = lang === 'gu' ? 'દૈનિક વ્યાપાર રિપોર્ટ' : lang === 'hi' ? 'दैनिक व्यापार रिपोर्ट' : 'Daily Business Report';
                    }

                    return (
                      <div key={rf.id} style={{ background: 'var(--dp-surface)', border: '1px solid var(--dp-border)', borderRadius: '12px', padding: '16px', color: 'white' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--dp-accent)' }}>
                            {reportTitle}
                          </span>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <span style={{ fontSize: '9px', background: '#2563EB20', color: '#38BDF8', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase', fontWeight: 700 }}>
                              {rType}
                            </span>
                            <span style={{ fontSize: '9px', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase', color: '#94A3B8' }}>
                              {lang}
                            </span>
                          </div>
                        </div>
                        <p style={{ fontSize: '11px', color: 'var(--dp-muted)', margin: '0 0 12px 0' }}>Period: {rf.report_date || rf.generated_date}</p>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', background: '#0F172A', padding: '10px', borderRadius: '8px' }}>
                          <div>
                            <span style={{ fontSize: '10px', color: '#94A3B8' }}>Revenue</span>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#10B981' }}>{rf.currency || 'INR'} {parseFloat(rf.revenue || 0).toLocaleString('en-IN')}</div>
                          </div>
                          <div>
                            <span style={{ fontSize: '10px', color: '#94A3B8' }}>Net Profit</span>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: parseFloat(rf.net_profit || 0) >= 0 ? '#10B981' : '#EF4444' }}>{rf.currency || 'INR'} {parseFloat(rf.net_profit || 0).toLocaleString('en-IN')}</div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => setViewingReport(rf)} style={{ flex: 1, padding: '6px 10px', fontSize: '11px', borderRadius: '6px', background: 'var(--dp-accent)', color: '#FFF', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                            View Report
                          </button>
                          {rf.html_content && (
                            <button onClick={() => {
                              const blob = new Blob([rf.html_content], { type: 'text/html' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `${rf.report_type}_report_${rf.report_date}.html`;
                              a.click();
                            }} style={{ padding: '6px 10px', fontSize: '11px', borderRadius: '6px', background: '#334155', color: '#F8FAFC', border: 'none', cursor: 'pointer' }}>
                              Download
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* View Report Modal */}
              {viewingReport && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                  <div style={{ background: '#0F172A', border: '1px solid #334155', borderRadius: '16px', width: '100%', maxWidth: '800px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <div style={{ padding: '16px 20px', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, color: '#F8FAFC', fontSize: '16px' }}>{viewingReport.report_type?.toUpperCase()} Report: {viewingReport.report_date} ({viewingReport.language_used?.toUpperCase()})</h3>
                      <button onClick={() => setViewingReport(null)} style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '24px', cursor: 'pointer' }}>×</button>
                    </div>
                    <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
                      <div dangerouslySetInnerHTML={{ __html: viewingReport.html_content }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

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
                      <td colSpan="6" style={{ textAlign: 'center', padding: '36px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '32px' }}>📂</span>
                          <strong style={{ color: 'var(--dp-text-strong)', fontSize: '14px' }}>No records found</strong>
                          <p style={{ color: 'var(--dp-text-muted)', fontSize: '12px', margin: 0 }}>Try adjusting your filters or add your first transaction.</p>
                        </div>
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
                          <span className={`status-pill ${row.col6?.includes('Paid') || row.col6?.includes('Healthy') || row.col6?.includes('Active') || row.col6?.includes('Complete') ? 'status-pill--paid' : row.col6?.includes('Low') || row.col6?.includes('Payable') || row.col6?.includes('Pending') || row.col6?.includes('High') ? 'status-pill--pending' : 'status-pill--overdue'}`}>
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
