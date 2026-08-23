import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';

export default function ImportHub({ onImportSuccess }) {
  const { t, i18n } = useTranslation();

  // ─── 12 Import Modules — Reactive Plain-language labels ─────────────
  const SCHEMAS = useMemo(() => ({
    products: {
      label: t('importhub.items.products', 'Your products & stock'),
      icon: '📦',
      desc: t('importhub.items.products_desc', 'Add the items you sell — name, price, and how much stock you have.'),
      tier: 1,
      fields: [
        { key: 'product_name', label: t('importhub.fields.product_name', 'Item / Product Name'), required: true, type: 'text' },
        { key: 'sku', label: t('importhub.fields.sku', 'Product Code / SKU'), required: true, type: 'text' },
        { key: 'barcode', label: t('importhub.fields.barcode', 'Barcode'), required: false, type: 'text' },
        { key: 'category', label: t('importhub.fields.category', 'Category'), required: false, type: 'text', defaultValue: 'General' },
        { key: 'brand', label: t('importhub.fields.brand', 'Brand'), required: false, type: 'text' },
        { key: 'unit', label: t('importhub.fields.unit', 'Unit'), required: false, type: 'text', defaultValue: 'pcs' },
        { key: 'cost_price', label: t('importhub.fields.cost_price', 'Cost Price (₹)'), required: true, type: 'number' },
        { key: 'selling_price', label: t('importhub.fields.selling_price', 'Selling Price (₹)'), required: true, type: 'number' },
        { key: 'stock_quantity', label: t('importhub.fields.stock_quantity', 'Stock Quantity'), required: false, type: 'number', defaultValue: 0 },
        { key: 'min_stock', label: t('importhub.fields.min_stock', 'Min Stock Alert'), required: false, type: 'number', defaultValue: 5 },
        { key: 'supplier', label: t('importhub.fields.supplier', 'Supplier Source'), required: false, type: 'text' },
        { key: 'location', label: t('importhub.fields.location', 'Shelf Location'), required: false, type: 'text' },
      ]
    },
    sales: {
      label: t('importhub.items.sales', 'What did you sell?'),
      icon: '🧾',
      desc: t('importhub.items.sales_desc', "Record today's sales — what was sold, to whom, and how they paid."),
      tier: 1,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'invoice_number', label: t('importhub.fields.invoice_number', 'Bill / Invoice Number'), required: true, type: 'text' },
        { key: 'customer_name', label: t('importhub.fields.customer_name', 'Customer Name'), required: true, type: 'text', defaultValue: 'Cash Sale' },
        { key: 'product_name', label: t('importhub.fields.item_sold', 'Item / Product Name'), required: true, type: 'text' },
        { key: 'qty', label: t('importhub.fields.qty', 'Quantity'), required: true, type: 'number', defaultValue: 1 },
        { key: 'selling_price', label: t('importhub.fields.selling_price', 'Selling Price (₹)'), required: true, type: 'number' },
        { key: 'discount', label: t('importhub.fields.discount', 'Discount (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'tax_rate', label: t('importhub.fields.tax_rate', 'Tax %'), required: false, type: 'number', defaultValue: 18 },
        { key: 'payment_mode', label: t('importhub.fields.payment_mode', 'Paid By'), required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
        { key: 'total_amount', label: t('importhub.fields.total_amount', 'Total Amount (₹)'), required: true, type: 'number' },
      ]
    },
    expenses: {
      label: t('importhub.items.expenses', 'What did you spend?'),
      icon: '💸',
      desc: t('importhub.items.expenses_desc', 'Add your expenses — rent, wages, electricity, transport, anything you paid.'),
      tier: 1,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'category', label: t('importhub.fields.expense_category', 'What For (Category)'), required: true, type: 'select', options: ['Rent', 'Salary', 'Electricity', 'Internet', 'Transport', 'Marketing', 'Packaging', 'Other'] },
        { key: 'description', label: t('importhub.fields.description', 'Short Note / Description'), required: true, type: 'text' },
        { key: 'amount', label: t('importhub.fields.amount', 'Amount (₹)'), required: true, type: 'number' },
        { key: 'payment_mode', label: t('importhub.fields.payment_mode', 'Paid By'), required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
      ]
    },
    customers: {
      label: t('importhub.items.customers', 'Who owes you money?'),
      icon: '👥',
      desc: t('importhub.items.customers_desc', 'Add your customers and track how much they owe you.'),
      tier: 2,
      fields: [
        { key: 'customer_name', label: t('importhub.fields.customer_name', 'Customer Name'), required: true, type: 'text' },
        { key: 'phone', label: t('importhub.fields.phone', 'Phone Number'), required: true, type: 'text' },
        { key: 'email', label: t('importhub.fields.email', 'Email Address'), required: false, type: 'text' },
        { key: 'address', label: t('importhub.fields.address', 'Address'), required: false, type: 'text' },
        { key: 'gstin', label: t('importhub.fields.gstin', 'GST Number (Optional)'), required: false, type: 'text' },
        { key: 'credit_limit', label: t('importhub.fields.credit_limit', 'Max Credit Limit (₹)'), required: false, type: 'number' },
        { key: 'opening_balance', label: t('importhub.fields.opening_balance', 'Opening Balance (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    suppliers: {
      label: t('importhub.items.suppliers', 'Who do you owe money to?'),
      icon: '🚚',
      desc: t('importhub.items.suppliers_desc', 'Add suppliers you buy from and track what you owe them.'),
      tier: 2,
      fields: [
        { key: 'supplier_name', label: t('importhub.fields.supplier_name', 'Supplier Name'), required: true, type: 'text' },
        { key: 'phone', label: t('importhub.fields.phone', 'Phone Number'), required: true, type: 'text' },
        { key: 'gstin', label: t('importhub.fields.gstin', 'GST Number (Optional)'), required: false, type: 'text' },
        { key: 'email', label: t('importhub.fields.email', 'Email Address'), required: false, type: 'text' },
        { key: 'address', label: t('importhub.fields.address', 'Address'), required: false, type: 'text' },
        { key: 'opening_balance', label: t('importhub.fields.opening_balance', 'Opening Balance (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    purchases: {
      label: t('importhub.items.purchases', 'Stock you bought'),
      icon: '🛒',
      desc: t('importhub.items.purchases_desc', 'Record the goods you purchased from suppliers.'),
      tier: 2,
      fields: [
        { key: 'supplier_name', label: t('importhub.fields.bought_from', 'Bought From'), required: true, type: 'text' },
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'invoice_number', label: t('importhub.fields.invoice_number', 'Bill / Invoice Number'), required: true, type: 'text' },
        { key: 'product_name', label: t('importhub.fields.product_name', 'Product Name'), required: true, type: 'text' },
        { key: 'qty', label: t('importhub.fields.qty', 'Quantity'), required: true, type: 'number', defaultValue: 1 },
        { key: 'cost_price', label: t('importhub.fields.cost_price', 'Cost Price (₹)'), required: true, type: 'number' },
        { key: 'total_amount', label: t('importhub.fields.total_amount', 'Total Amount (₹)'), required: true, type: 'number' },
      ]
    },
    payments: {
      label: t('importhub.items.payments', 'Payments received & given'),
      icon: '💳',
      desc: t('importhub.items.payments_desc', 'Track money coming in from customers and going out to suppliers.'),
      tier: 2,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'party_name', label: t('importhub.fields.customer_name', 'Who'), required: true, type: 'text' },
        { key: 'type', label: t('importhub.fields.payment_mode', 'Received or given'), required: true, type: 'select', options: ['payment_in', 'payment_out'] },
        { key: 'amount', label: t('importhub.fields.amount', 'Amount (₹)'), required: true, type: 'number' },
        { key: 'payment_mode', label: t('importhub.fields.payment_mode', 'How'), required: true, type: 'select', options: ['upi', 'cash', 'bank'] },
        { key: 'ref_number', label: t('importhub.fields.invoice_number', 'Reference / receipt no.'), required: false, type: 'text' },
      ]
    },
    stock_movements: {
      label: t('importhub.items.stock_movements', 'Stock changes'),
      icon: '🔄',
      desc: t('importhub.items.stock_movements_desc', 'Record returns, damaged items, or fix stock counts.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'sku', label: t('importhub.fields.sku', 'Product code'), required: true, type: 'text' },
        { key: 'type', label: t('importhub.fields.category', 'Why'), required: true, type: 'select', options: ['Sold', 'Returned', 'Damaged', 'Expired', 'Corrected'] },
        { key: 'qty', label: t('importhub.fields.qty', 'How many (+/-)'), required: true, type: 'number' },
        { key: 'reason', label: t('importhub.fields.description', 'Note'), required: false, type: 'text' },
      ]
    },
    cashflow: {
      label: t('importhub.items.cashflow', 'Cash in your register'),
      icon: '💵',
      desc: t('importhub.items.cashflow_desc', 'Track how much cash you started with, received, and spent each day.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'opening_cash', label: t('importhub.fields.opening_balance', 'Started with (₹)'), required: true, type: 'number' },
        { key: 'cash_in', label: t('importhub.fields.amount', 'Cash came in (₹)'), required: true, type: 'number' },
        { key: 'cash_out', label: t('importhub.fields.amount', 'Cash went out (₹)'), required: true, type: 'number' },
        { key: 'closing_cash', label: t('importhub.fields.amount', 'Ended with (₹)'), required: true, type: 'number' },
        { key: 'bank_deposit', label: t('importhub.fields.amount', 'Deposited to bank (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'upi_collections', label: t('importhub.fields.amount', 'UPI received (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    employees: {
      label: t('importhub.items.employees', 'Staff & salary'),
      icon: '👷',
      desc: t('importhub.items.employees_desc', 'Keep track of your staff, their attendance, and salary payments.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'employee_name', label: t('importhub.fields.customer_name', 'Staff Name'), required: true, type: 'text' },
        { key: 'attendance', label: t('importhub.fields.category', 'Present today?'), required: true, type: 'select', options: ['Present', 'Absent', 'Leave'] },
        { key: 'salary', label: t('importhub.fields.amount', 'Salary paid (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'incentives', label: t('importhub.fields.discount', 'Bonus (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    returns: {
      label: t('importhub.items.returns', 'Returns & refunds'),
      icon: '↩️',
      desc: t('importhub.items.returns_desc', 'Record items customers returned or items you sent back to suppliers.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'type', label: t('importhub.fields.category', 'Who returned'), required: true, type: 'select', options: ['Customer returned', 'Sent back to supplier'] },
        { key: 'invoice_ref', label: t('importhub.fields.invoice_number', 'Original bill no.'), required: true, type: 'text' },
        { key: 'product_name', label: t('importhub.fields.product_name', 'Product Name'), required: true, type: 'text' },
        { key: 'qty', label: t('importhub.fields.qty', 'How many'), required: true, type: 'number' },
        { key: 'refund_amount', label: t('importhub.fields.amount', 'Refund amount (₹)'), required: true, type: 'number' },
      ]
    },
    business_summary: {
      label: t('importhub.items.business_summary', 'Daily summary'),
      icon: '📊',
      desc: t('importhub.items.business_summary_desc', 'Log your end-of-day totals — how many customers, total sales, profit.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('importhub.fields.date', 'Date'), required: true, type: 'date' },
        { key: 'total_orders', label: t('importhub.fields.qty', 'How many sales'), required: true, type: 'number' },
        { key: 'customers_served', label: t('importhub.fields.qty', 'Customers served'), required: true, type: 'number' },
        { key: 'revenue', label: t('importhub.fields.total_amount', 'Total sales (₹)'), required: true, type: 'number' },
        { key: 'profit', label: t('importhub.fields.total_amount', 'Profit (₹)'), required: true, type: 'number' },
        { key: 'loss', label: t('importhub.fields.discount', 'Loss (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'pending_orders', label: t('importhub.fields.qty', 'Pending orders'), required: false, type: 'number', defaultValue: 0 },
      ]
    }
  }), [t, i18n.language]);

  // ─── Tier definitions for progressive disclosure ─────────────────────────────
  const TIER_CONFIG = useMemo(() => ({
    1: { title: t('importhub.essentials', 'Start here — the essentials'), subtitle: t('importhub.essentials_sub', "These are the things you'll use every day.") },
    2: { title: t('importhub.people', 'People & payments'), subtitle: t('importhub.people_sub', 'Track who owes you and who you owe.') },
    3: { title: t('importhub.other', 'Other records'), subtitle: t('importhub.other_sub', 'Useful when you need them, but not daily.') },
  }), [t, i18n.language]);

  // Navigation states
  const [activeModule, setActiveModule] = useState(null); // ID of selected module card
  const [workspaceTab, setWorkspaceTab] = useState('manual');
  const [showTier3, setShowTier3] = useState(false);

  // File Upload states
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [parsedData, setParsedData] = useState([]);
  const [mapping, setMapping] = useState({});
  const [uploadStep, setUploadStep] = useState(1); // 1: Drop, 2: Map, 3: Validate & Edit, 4: Done

  // Validation grid states
  const [validationRows, setValidationRows] = useState([]);
  const [duplicateMode, setDuplicateMode] = useState('skip'); // 'skip', 'overwrite', 'merge'
  const [progressMsg, setProgressMsg] = useState('');
  const [importHistory, setImportHistory] = useState([]);

  // Manual Form entries states
  const [manualFormValues, setManualFormValues] = useState({});
  const [formErrors, setFormErrors] = useState({});

  const fileInputRef = useRef(null);

  // Load history from localStorage safely
  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]');
      setImportHistory(Array.isArray(history) ? history : []);
    } catch (e) {
      setImportHistory([]);
    }
  }, [activeModule]);

  // Set default manual form values when switching modules
  useEffect(() => {
    if (activeModule && SCHEMAS[activeModule]) {
      const defaults = {};
      SCHEMAS[activeModule].fields.forEach(f => {
        defaults[f.key] = f.defaultValue !== undefined ? f.defaultValue : '';
      });
      setManualFormValues(defaults);
      setFormErrors({});
      setFile(null);
      setUploadStep(1);
    }
  }, [activeModule]);

  const downloadTemplateDirect = (moduleKey) => {
    if (!SCHEMAS[moduleKey]) return;
    const fields = SCHEMAS[moduleKey].fields.map(f => f.label);
    const ws = XLSX.utils.aoa_to_sheet([fields]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `VyaparBuddy_${moduleKey}_Template.xlsx`);
  };

  // Helper: get record count for a module safely
  const getRecordCount = (moduleKey) => {
    try {
      const manualRecs = manualDataService.getRecords(moduleKey);
      if (Array.isArray(manualRecs) && manualRecs.length > 0) {
        return manualRecs.length;
      }
      if (Array.isArray(importHistory)) {
        return importHistory.filter(h => h && h.module === moduleKey).reduce((sum, h) => sum + (parseInt(h.count) || 0), 0);
      }
      return 0;
    } catch (e) {
      return 0;
    }
  };

  // Helper: get friendly status text
  const getStatusText = (moduleKey) => {
    const count = getRecordCount(moduleKey);
    if (count === 0) return t('importhub.status_empty', 'Not added yet — tap to get started');
    return t('importhub.status_records', '{{count}} records added', { count });
  };

  // ─── Render a single module card ──────────────────────────────────────────────
  const renderCard = (key, mod, size = 'normal') => {
    const count = getRecordCount(key);
    const hasData = count > 0;

    return (
      <div
        key={key}
        className={`dp-import-module-card dp-import-card--${size} ${hasData ? 'dp-import-card--active' : ''}`}
        onClick={() => { setActiveModule(key); setWorkspaceTab('manual'); }}
        style={{
          '--card-accent': mod.tier === 1 ? 'rgba(139, 92, 246, 0.15)' : mod.tier === 2 ? 'rgba(6, 214, 160, 0.12)' : 'rgba(100, 116, 139, 0.1)'
        }}
      >
        <div className="dp-import-card-hdr">
          <span className="dp-import-card-icon">{mod.icon}</span>
          <span className={`dp-import-card-badge ${hasData ? 'dp-import-card-badge--has-data' : ''}`}>
            {hasData ? `✓ ${count}` : '—'}
          </span>
        </div>
        <h3>{mod.label}</h3>
        <p>{mod.desc}</p>
        <div className="dp-import-card-footer">
          <span className={`dp-import-card-status ${hasData ? 'dp-import-card-status--done' : ''}`}>
            {getStatusText(key)}
          </span>
          <div className="dp-import-card-actions">
            <button
              className="dp-import-card-btn dp-import-card-btn--primary"
              onClick={(e) => {
                e.stopPropagation();
                setActiveModule(key);
                setWorkspaceTab('manual');
              }}
            >
              ✏️ {t('common.add', 'Add')}
            </button>
            <button
              className="dp-import-card-btn dp-import-card-btn--secondary"
              onClick={(e) => {
                e.stopPropagation();
                setActiveModule(key);
                setWorkspaceTab('upload');
              }}
              title={t('importhub.upload_excel', 'Import from Excel or CSV file')}
            >
              📁 {t('common.file', 'File')}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (!activeModule) {
    const tier1 = Object.entries(SCHEMAS).filter(([, m]) => m.tier === 1);
    const tier2 = Object.entries(SCHEMAS).filter(([, m]) => m.tier === 2);
    const tier3 = Object.entries(SCHEMAS).filter(([, m]) => m.tier === 3);

    return (
      <div className="dp-import-workspace animate-fade-in">
        <div className="dp-import-header">
          <div>
            <h2 className="dp-import-title">{t('importhub.title', 'What do you want to add today?')}</h2>
            <p className="dp-import-subtitle">{t('importhub.subtitle', 'Pick a section to add your business data — type it in or upload a file.')}</p>
          </div>
        </div>

        {/* ── Tier 1: Daily Essentials (large hero cards) ── */}
        <div className="dp-import-tier">
          <div className="dp-import-tier-header">
            <h3 className="dp-import-tier-title">📌 {TIER_CONFIG[1].title}</h3>
            <p className="dp-import-tier-subtitle">{TIER_CONFIG[1].subtitle}</p>
          </div>
          <div className="dp-import-cards-grid dp-import-cards--tier1">
            {tier1.map(([key, mod]) => renderCard(key, mod, 'hero'))}
          </div>
        </div>

        {/* ── Tier 2: People & Payments (medium cards) ── */}
        <div className="dp-import-tier">
          <div className="dp-import-tier-header">
            <h3 className="dp-import-tier-title">👥 {TIER_CONFIG[2].title}</h3>
            <p className="dp-import-tier-subtitle">{TIER_CONFIG[2].subtitle}</p>
          </div>
          <div className="dp-import-cards-grid dp-import-cards--tier2">
            {tier2.map(([key, mod]) => renderCard(key, mod, 'normal'))}
          </div>
        </div>

        {/* ── Tier 3: Collapsed "Other records" ── */}
        <div className="dp-import-tier dp-import-tier--collapsible">
          <button
            className="dp-import-tier-toggle"
            onClick={() => setShowTier3(!showTier3)}
          >
            <div>
              <h3 className="dp-import-tier-title">📂 {TIER_CONFIG[3].title}</h3>
              <p className="dp-import-tier-subtitle">{TIER_CONFIG[3].subtitle}</p>
            </div>
            <span className={`dp-import-tier-arrow ${showTier3 ? 'dp-import-tier-arrow--open' : ''}`}>
              ▾
            </span>
          </button>
          {showTier3 && (
            <div className="dp-import-cards-grid dp-import-cards--tier3 animate-fade-in">
              {tier3.map(([key, mod]) => renderCard(key, mod, 'compact'))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Module Workspace Panel ───────────────────────────────────────────────
  const schema = SCHEMAS[activeModule];

  // Template Download Utility
  const downloadTemplate = () => {
    const headerRow = schema.fields.map(f => f.label);
    const ws = XLSX.utils.aoa_to_sheet([headerRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `VyaparBuddy_${activeModule}_Template.xlsx`);
  };

  // ─── Excel/CSV Parsers ─────────────────────────────────────────────────────
  const handleFileDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      parseFile(droppedFile);
    }
  };

  const handleBrowseFile = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseFile(selectedFile);
    }
  };

  const parseFile = (fileObj) => {
    const extension = fileObj.name.split('.').pop().toLowerCase();
    if (extension === 'csv') {
      Papa.parse(fileObj, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.data.length > 0) {
            const sheetHeaders = Object.keys(results.data[0]);
            setHeaders(sheetHeaders);
            setParsedData(results.data);
            autoMapColumns(sheetHeaders);
            setUploadStep(2);
          }
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        if (jsonData.length > 0) {
          const sheetHeaders = Object.keys(jsonData[0]);
          setHeaders(sheetHeaders);
          setParsedData(jsonData);
          autoMapColumns(sheetHeaders);
          setUploadStep(2);
        }
      };
      reader.readAsArrayBuffer(fileObj);
    }
  };

  // ─── Perfect Auto-Mapping Engine ────────────────────────────────────────────
  // Maps every known real-world CSV column name variation → canonical field key
  const FIELD_ALIASES = {
    // Products
    product_name:    ['product_name','productname','item','itemname','item_name','name','product','goods','description','product description','product_description','mal','vastu','item description','title','product title'],
    sku:             ['sku','product_code','productcode','code','barcode','product_id','item_code','itemcode','part_no','partno','part number','model','model_no','stock_keeping_unit'],
    barcode:         ['barcode','bar_code','ean','ean_code','ean13','upc','upc_code','gtin'],
    category:        ['category','cat','product_category','item_category','type','group','department','section'],
    brand:           ['brand','brand_name','manufacturer','make','company','vendor_brand'],
    unit:            ['unit','uom','unit_of_measure','measurement','measure','pack_unit','unit_type','units'],
    cost_price:      ['cost_price','costprice','cost','purchase_price','purchaseprice','cp','buying_price','buy_price','mrp_cost','landed_cost','wholesale_price'],
    selling_price:   ['selling_price','sellingprice','sale_price','salesprice','price','sp','mrp','retail_price','list_price','unit_price','rate'],
    stock_quantity:  ['stock_quantity','stockquantity','stock','qty','quantity','current_stock','opening_stock','inventory','units_in_stock','available_qty','balance_qty','on_hand'],
    min_stock:       ['min_stock','minstock','minimum_stock','reorder_point','reorder_level','min_qty','minimum_quantity','safety_stock','reorder'],
    supplier:        ['supplier','vendor','supplier_name','vendorname','source','manufacturer'],
    location:        ['location','shelf','bin','shelf_location','warehouse','storage','bin_no','rack'],

    // Sales / Invoice
    date:            ['date','invoice_date','sale_date','bill_date','order_date','transaction_date','payment_date','entry_date','dt','tarikh'],
    invoice_number:  ['invoice_number','invoicenumber','invoice_no','invoiceno','bill_no','billno','bill_number','order_no','receipt_no','ref_no','inv_no','voucher_no'],
    customer_name:   ['customer_name','customername','customer','client','buyer','party','party_name','consumer','sold_to','bill_to','client_name','name','kharidar'],
    qty:             ['qty','quantity','units','pieces','pcs','count','no_of_items','number_of_items','sold_qty','purchase_qty','amount_ordered'],
    discount:        ['discount','disc','discount_amount','rebate','discount_rs','discount_inr','deduction'],
    tax_rate:        ['tax_rate','tax','gst','gst_pct','tax_percent','tax_percentage','tax%','gst%','igst','cgst','sgst','vat'],
    payment_mode:    ['payment_mode','paymentmode','mode_of_payment','payment_method','paid_by','paid_via','pay_mode','tender','mode','transaction_mode'],
    total_amount:    ['total_amount','totalamount','total','net_amount','net_total','bill_amount','invoice_amount','grand_total','payable','amount_payable','final_amount','sale_amount'],
    product_name:    ['product_name','productname','item','itemname','item_name','name','product','goods','description','item_description','title'],

    // Expenses
    amount:          ['amount','expense_amount','value','sum','payment','paid','total','cash','inr','rs'],
    description:     ['description','desc','narration','details','note','notes','remarks','particular','particulars','ledger','head'],

    // Customers / Suppliers
    phone:           ['phone','mobile','contact','contact_no','phone_number','mobile_number','cell','tel','telephone','whatsapp','mob'],
    email:           ['email','email_address','emailid','mail','e_mail'],
    address:         ['address','addr','location','full_address','billing_address','shipping_address','area','city_address'],
    gstin:           ['gstin','gst_no','gst_number','gstin_no','tax_id','vat_no','gst_id'],
    credit_limit:    ['credit_limit','creditlimit','credit','max_credit','limit','credit_days'],
    opening_balance: ['opening_balance','openingbalance','balance','opening_bal','bal','ob','previous_balance','carry_forward','dues','outstanding','due_amount'],
    supplier_name:   ['supplier_name','suppliername','supplier','vendor','vendor_name','party','bought_from','seller'],

    // Payments
    party_name:      ['party_name','partyname','party','customer_name','supplier_name','client','from','to','payee','payer','name'],
    type:            ['type','payment_type','transaction_type','category','mode','direction'],
    ref_number:      ['ref_number','refnumber','ref_no','reference','reference_no','receipt_no','cheque_no','utr','transaction_id'],

    // Stock Movements
    reason:          ['reason','note','notes','remarks','description','comment'],

    // Cashflow
    opening_cash:    ['opening_cash','opening_balance','cash_opening','starting_cash','begin_cash','ob_cash'],
    cash_in:         ['cash_in','cash_received','cash_inflow','receipts','collections','cash_collected'],
    cash_out:        ['cash_out','cash_paid','cash_outflow','payments','disbursements','cash_spent'],
    closing_cash:    ['closing_cash','closing_balance','end_cash','cash_closing','closing_bal'],
    bank_deposit:    ['bank_deposit','deposit','bank','bank_transfer','deposited'],
    upi_collections: ['upi_collections','upi','upi_received','digital','digital_collections','online_receipts'],

    // Employees
    employee_name:   ['employee_name','employeename','employee','staff','worker','name','staff_name','worker_name'],
    attendance:      ['attendance','present','status','attend'],
    salary:          ['salary','pay','wages','wage','monthly_salary','basic_salary'],
    incentives:      ['incentives','bonus','incentive','extra','overtime'],

    // Returns
    invoice_ref:     ['invoice_ref','invoice_no','original_invoice','ref_invoice','bill_ref','original_bill'],
    refund_amount:   ['refund_amount','refund','return_amount','credit','credit_amount'],

    // Business Summary
    total_orders:    ['total_orders','orders','no_of_bills','bills_count','invoices','transactions'],
    customers_served:['customers_served','customers','walk_in','footfall','visitors'],
    revenue:         ['revenue','sales','gross_sales','total_sales','turnover','income'],
    profit:          ['profit','net_profit','margin','earnings'],
    loss:            ['loss','net_loss','deficit'],
    pending_orders:  ['pending_orders','pending','backorders','open_orders'],
  };

  const autoMapColumns = (fileHeaders) => {
    if (!activeModule || !SCHEMAS[activeModule]) return;
    const newMapping = {};
    const usedHeaders = new Set(); // prevent double-mapping same CSV col to two fields

    SCHEMAS[activeModule].fields.forEach(field => {
      const aliases = FIELD_ALIASES[field.key] || [field.key];

      // Pass 1: exact match (case-insensitive, stripped)
      let matched = fileHeaders.find(h => {
        if (usedHeaders.has(h)) return false;
        const hClean = h.toLowerCase().replace(/[\s_\-().]/g, '');
        return aliases.some(a => a.replace(/[\s_\-().]/g, '') === hClean);
      });

      // Pass 2: contains match (for partially named columns)
      if (!matched) {
        matched = fileHeaders.find(h => {
          if (usedHeaders.has(h)) return false;
          const hClean = h.toLowerCase().replace(/[\s_\-().]/g, '');
          return aliases.some(a => {
            const aC = a.replace(/[\s_\-().]/g, '');
            return hClean.includes(aC) || aC.includes(hClean);
          });
        });
      }

      // Pass 3: fuzzy token similarity (handles abbreviations)
      if (!matched) {
        matched = fileHeaders.find(h => {
          if (usedHeaders.has(h)) return false;
          const hTokens = h.toLowerCase().split(/[\s_\-().]+/);
          return aliases.some(a => {
            const aTokens = a.split(/[\s_\-().]+/);
            // shared tokens
            return aTokens.some(at => hTokens.some(ht => ht.length > 2 && ht === at));
          });
        });
      }

      if (matched) usedHeaders.add(matched);
      newMapping[field.key] = matched || '';
    });

    setMapping(newMapping);
  };

  // ─── Diagnostics & Validation System ─────────────────────────────────────────
  const validateImportData = () => {
    const rows = [];
    const localProducts = manualDataService.getRecords('products');
    const localCustomers = manualDataService.getRecords('customers');
    const localSuppliers = manualDataService.getRecords('suppliers');

    parsedData.forEach((row, idx) => {
      const data = {};
      const errors = [];
      let isDuplicate = false;

      schema.fields.forEach(field => {
        const h = mapping[field.key];
        const rawVal = h ? String(row[h] ?? '').trim() : '';
        data[field.key] = rawVal !== '' ? rawVal : (field.defaultValue !== undefined ? String(field.defaultValue) : '');

        // 1. Required fields check
        if (field.required && !data[field.key]) {
          errors.push(`Missing Required field: ${field.label}`);
        }

        // 2. Numeric checks
        if (field.type === 'number' && data[field.key]) {
          if (isNaN(parseFloat(data[field.key]))) {
            errors.push(`${field.label} must be a number`);
          }
        }
      });

      // 3. Smart pattern/duplicate validations
      if (activeModule === 'products') {
        isDuplicate = localProducts.some(p => p.sku === data.sku && p.sku !== '');
        if (parseFloat(data.stock_quantity) < 0) {
          errors.push('Negative stock values not allowed');
        }
      }
      if (activeModule === 'customers') {
        isDuplicate = localCustomers.some(c => c.phone === data.phone && c.phone !== '');
        if (data.phone && !/^\d{10}$/.test(data.phone)) {
          errors.push('Invalid Mobile (must be 10 digits)');
        }
        if (data.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstin)) {
          errors.push('Invalid GSTIN format');
        }
      }
      if (activeModule === 'suppliers') {
        isDuplicate = localSuppliers.some(s => s.phone === data.phone && s.phone !== '');
        if (data.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstin)) {
          errors.push('Invalid GSTIN format');
        }
      }
      if (activeModule === 'sales') {
        if (!data.product_name) {
          errors.push('Item / Product Name is required');
        }
      }

      rows.push({ originalIndex: idx, data, errors, isDuplicate });
    });

    setValidationRows(rows);
    setUploadStep(3);
  };

  // Inline cell grid changes re-validation
  const handleCellGridEdit = (rIdx, fieldKey, val) => {
    const updated = [...validationRows];
    updated[rIdx].data[fieldKey] = val;

    // Run re-validation
    const data = updated[rIdx].data;
    const errors = [];
    schema.fields.forEach(field => {
      if (field.required && !data[field.key]) {
        errors.push(`Missing Required field: ${field.label}`);
      }
      if (field.type === 'number' && data[field.key]) {
        if (isNaN(parseFloat(data[field.key]))) {
          errors.push(`${field.label} must be a number`);
        }
      }
    });

    if (activeModule === 'products' && parseFloat(data.stock_quantity) < 0) {
      errors.push('Negative stock values not allowed');
    }
    if (activeModule === 'customers') {
      if (data.phone && !/^\d{10}$/.test(data.phone)) {
        errors.push('Invalid Mobile (must be 10 digits)');
      }
      if (data.gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstin)) {
        errors.push('Invalid GSTIN format');
      }
    }

    updated[rIdx].errors = errors;
    setValidationRows(updated);
  };

  // ─── Core Save & Sync to PostgreSQL Database ─────────────────────────────────
  const saveRecordsToDatabase = async (validRecords) => {
    setProgressMsg('Saving records to PostgreSQL database...');
    try {
      const { api } = await import('../../api/authService');
      const payload = {
        products: activeModule === 'products' ? validRecords : [],
        customers: activeModule === 'customers' ? validRecords : [],
        suppliers: activeModule === 'suppliers' ? validRecords : [],
        expenses: activeModule === 'expenses' ? validRecords : [],
        invoices: activeModule === 'sales' ? validRecords : [],
        purchases: activeModule === 'purchases' ? validRecords : [],
        payments: activeModule === 'payments' ? validRecords : [],
        stock_movements: activeModule === 'stock_movements' ? validRecords : [],
        cashflow: activeModule === 'cashflow' ? validRecords : []
      };

      await api.post('/dashboard/migrate-local-data/', payload);

      // Persist to local manual storage so getRecordCount(activeModule) immediately reflects the count & displays tick mark (✓)
      const existingLocal = manualDataService.getRecords(activeModule);
      const newRecords = validRecords.map(r => ({
        ...r,
        id: r.id || (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11)),
        created_at: new Date().toISOString()
      }));
      const combined = [...existingLocal, ...newRecords];
      localStorage.setItem('vyaparbuddy_manual_' + activeModule, JSON.stringify(combined));

      // Trigger full backend synchronization to update today stats & database parity
      try {
        const { syncService } = await import('../../services/syncService');
        await syncService.syncFromBackend();
      } catch (syncErr) {
        console.warn('Post-import backend sync notice:', syncErr);
      }

      const newLog = {
        id: 'import_' + Date.now(),
        module: activeModule,
        date: new Date().toISOString(),
        count: validRecords.length,
        records: validRecords,
      };

      const updatedHistory = [newLog, ...importHistory];
      localStorage.setItem('vyaparbuddy_import_history', JSON.stringify(updatedHistory));
      setImportHistory(updatedHistory);

      setProgressMsg('');
      setUploadStep(4);
      if (onImportSuccess) {
        onImportSuccess(`${validRecords.length} records saved to database.`);
      }
    } catch (err) {
      setProgressMsg('');
      alert(`Database Sync Error: ${err?.response?.data?.error || err.message}`);
    }
  };

  // ─── Commit Import & Sync to PostgreSQL Database ───────────────────────────
  const commitImportData = async () => {
    const validRecords = [];

    validationRows.forEach(row => {
      if (!row.errors || row.errors.length === 0) {
        validRecords.push(row.data);
      }
    });

    if (validRecords.length === 0) {
      alert('No valid records to import.');
      return;
    }

    await saveRecordsToDatabase(validRecords);
  };


  // Undo last import rollback
  const handleUndoImport = (historyId) => {
    if (window.confirm('Are you sure you want to rollback and undo all records from this import batch?')) {
      const batch = importHistory.find(h => h.id === historyId);
      if (!batch) return;

      const localProducts = manualDataService.getRecords('products');
      const localCustomers = manualDataService.getRecords('customers');
      const localSuppliers = manualDataService.getRecords('suppliers');

      batch.records.forEach(record => {
        // Rollback records
        if (batch.module === 'products') {
          const idx = localProducts.findIndex(p => p.sku === record.sku);
          if (idx !== -1) localProducts.splice(idx, 1);
        } else if (batch.module === 'customers') {
          const idx = localCustomers.findIndex(c => c.phone === record.phone);
          if (idx !== -1) localCustomers.splice(idx, 1);
        } else if (batch.module === 'suppliers') {
          const idx = localSuppliers.findIndex(s => s.phone === record.phone);
          if (idx !== -1) localSuppliers.splice(idx, 1);
        } else if (batch.module === 'expenses') {
          manualDataService.deleteRecord('expenses', record.id);
        } else if (batch.module === 'sales') {
          manualDataService.deleteRecord('sales', record.id);
          const match = localProducts.find(p => p.product_name && record.product_name && p.product_name.toLowerCase() === record.product_name.toLowerCase());
          if (match) {
            match.stock_quantity = (parseFloat(match.stock_quantity) || 0) + (parseFloat(record.qty) || 0);
          }
        }
      });

      if (batch.module === 'products') localStorage.setItem('vyaparbuddy_manual_products', JSON.stringify(localProducts));
      if (batch.module === 'customers') localStorage.setItem('vyaparbuddy_manual_customers', JSON.stringify(localCustomers));
      if (batch.module === 'suppliers') localStorage.setItem('vyaparbuddy_manual_suppliers', JSON.stringify(localSuppliers));

      // Remove from history list
      const updated = importHistory.filter(h => h.id !== historyId);
      localStorage.setItem('vyaparbuddy_import_history', JSON.stringify(updated));
      setImportHistory(updated);
      alert('Batch rollback complete.');
    }
  };

  // ─── Tailored Manual Entry Form Submission ──────────────────────────────────
  const handleManualFormChange = (key, val) => {
    setManualFormValues({ ...manualFormValues, [key]: val });
    if (formErrors[key]) setFormErrors({ ...formErrors, [key]: '' });
  };

  const handleManualFormSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    schema.fields.forEach(f => {
      if (f.required && !manualFormValues[f.key]) {
        errors[f.key] = `${f.label} is required`;
      }
    });

    // Validate phone pattern
    if (manualFormValues.phone && !/^\d{10}$/.test(manualFormValues.phone)) {
      errors.phone = 'Mobile must be exactly 10 digits';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Call save directly
    await saveRecordsToDatabase([manualFormValues]);
  };

  return (
    <div className="dp-import-hub-workspace animate-fade-in">
      {/* Upper breadcrumb panel */}
      <div className="dp-import-workspace-hdr">
        <button className="ob-btn ob-btn--ghost text-xs py-1 px-3" onClick={() => setActiveModule(null)}>
          ← {t('common.back', 'Back')}
        </button>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-2xl">{schema.icon}</span>
          <div>
            <h2 className="dp-import-title">{schema.label} {t('common.workspace', 'Workspace')}</h2>
            <p className="text-xs text-slate-400">{t('importhub.workspace_desc', 'Import sheets, type logs manually, or roll back past imports.')}</p>
          </div>
        </div>
      </div>

      {/* Workspace Navigation Tabs */}
      <div className="dp-import-tabs mt-4">
        {[
          { id: 'upload', label: t('importhub.csv_excel_import', 'CSV / Excel Import'), icon: '📂' },
          { id: 'manual', label: t('importhub.manual_log_entry', 'Manual Log Entry'), icon: '📝' },
          { id: 'history', label: t('importhub.import_history_log', 'Import History Log'), icon: '⏳' },
        ].map(tTab => (
          <button
            key={tTab.id}
            className={`dp-import-tab-btn ${workspaceTab === tTab.id ? 'dp-import-tab-btn--active' : ''}`}
            onClick={() => setWorkspaceTab(tTab.id)}
          >
            <span>{tTab.icon}</span> {tTab.label}
          </button>
        ))}
      </div>

      {/* Workspace Panel Render */}
      <div className="dp-import-workspace-panel mt-4">
        
        {/* Tab 1: Upload Workspace File */}
        {workspaceTab === 'upload' && (
          <div className="dp-import-upload-tab">
            {uploadStep === 1 && (
              <div className="flex flex-col items-center py-6">
                <div
                  className="dp-import-dropzone"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current.click()}
                >
                  <span className="dp-dropzone-icon">📥</span>
                  <h3>{t('importhub.drag_drop_template', 'Drag & Drop Excel / CSV Template here')}</h3>
                  <p>{t('importhub.or_click_select', 'or click to select a spreadsheet file from your local storage')}</p>
                  <span className="dp-dropzone-hint">{t('importhub.compatible_formats', 'Compatible formats: .xlsx, .xls, .csv')}</span>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleBrowseFile}
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  style={{ display: 'none' }}
                />
                <button className="ob-btn ob-btn--ghost mt-6" onClick={downloadTemplate}>
                  📥 {t('importhub.download_empty_template', 'Download Empty Excel Template')}
                </button>
              </div>
            )}

            {uploadStep === 2 && (
              <div className="dp-import-mapping-panel animate-slide-up">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <div>
                    <h4 style={{ margin: 0 }}>{t('importhub.schema_mapping', 'Smart Column Mapping')}</h4>
                    <p className="text-xs text-slate-400" style={{ marginTop: '0.25rem' }}>
                      {t('importhub.schema_mapping_desc', 'VyaparBuddy auto-detected your columns. Review and fix any unmapped fields.')}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    {/* Auto-map confidence summary */}
                    {(() => {
                      const total = schema.fields.length;
                      const mapped = schema.fields.filter(f => mapping[f.key]).length;
                      const pct = Math.round((mapped / total) * 100);
                      const color = pct >= 80 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
                      return (
                        <span style={{ background: 'rgba(255,255,255,0.06)', border: `1.5px solid ${color}`, borderRadius: '6px', padding: '4px 10px', fontSize: '0.78rem', color, fontWeight: 700 }}>
                          🎯 {mapped}/{total} Auto-Mapped ({pct}%)
                        </span>
                      );
                    })()}
                    <button
                      className="ob-btn ob-btn--ghost"
                      style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                      onClick={() => autoMapColumns(headers)}
                    >
                      🔄 Re-Auto Map
                    </button>
                  </div>
                </div>

                <div className="dp-mapping-grid">
                  <div className="dp-mapping-header-row">
                    <span>{t('importhub.field_schema', 'VyaparBuddy Field')}</span>
                    <span>{t('importhub.column_match', 'Your CSV Column')}</span>
                    <span style={{ textAlign: 'center' }}>{t('importhub.status', 'Status')}</span>
                  </div>
                  {schema.fields.map(f => {
                    const isMapped = !!mapping[f.key];
                    const isRequired = f.required;
                    const statusColor = isMapped ? '#22c55e' : isRequired ? '#ef4444' : '#94a3b8';
                    const statusIcon = isMapped ? '✅' : isRequired ? '⚠️' : '—';
                    const statusLabel = isMapped ? 'Matched' : isRequired ? 'Required' : 'Optional';
                    return (
                      <div key={f.key} className="dp-mapping-row" style={{ borderLeft: `3px solid ${statusColor}` }}>
                        <div className="dp-mapping-field-info">
                          <strong style={{ color: isMapped ? 'inherit' : isRequired ? '#fca5a5' : '#94a3b8' }}>{f.label}</strong>
                          {isRequired && <span className="text-red-400 ml-1">*</span>}
                          {isMapped && mapping[f.key] && (
                            <span style={{ display: 'block', fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                              ← "{mapping[f.key]}"
                            </span>
                          )}
                        </div>
                        <select
                          value={mapping[f.key] || ''}
                          onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                          className="ob-field__input"
                          style={{ borderColor: isMapped ? 'rgba(34,197,94,0.4)' : isRequired ? 'rgba(239,68,68,0.5)' : undefined }}
                        >
                          <option value="">-- {t('importhub.ignore_unmapped', 'Not Mapped')} --</option>
                          {headers.map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                        <div style={{ textAlign: 'center', fontSize: '0.8rem', color: statusColor, fontWeight: 600 }}>
                          {statusIcon} <span style={{ fontSize: '0.68rem' }}>{statusLabel}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Preview first row after mapping */}
                {parsedData.length > 0 && (
                  <div style={{ marginTop: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.75rem', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <p style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '0.5rem', fontWeight: 600 }}>
                      👁 PREVIEW — Row 1 of {parsedData.length} imported
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {schema.fields.filter(f => mapping[f.key]).map(f => (
                        <span key={f.key} style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '4px', padding: '2px 8px', fontSize: '0.7rem', color: '#a5b4fc' }}>
                          <strong>{f.label}:</strong> {String(parsedData[0][mapping[f.key]] ?? '—')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="dp-import-actions mt-6">
                  <button className="ob-btn ob-btn--ghost" onClick={() => setUploadStep(1)}>{t('common.back')}</button>
                  <button
                    className="ob-btn ob-btn--primary"
                    onClick={validateImportData}
                    disabled={schema.fields.filter(f => f.required).some(f => !mapping[f.key])}
                    title={schema.fields.filter(f => f.required && !mapping[f.key]).length > 0
                      ? `Map required fields first: ${schema.fields.filter(f => f.required && !mapping[f.key]).map(f => f.label).join(', ')}`
                      : 'Validate all rows'}
                  >
                    {t('importhub.validate_rows', 'Validate Mapped Rows')} →
                  </button>
                </div>
              </div>
            )}


            {uploadStep === 3 && (
              <div className="dp-import-validation-panel animate-slide-up">
                <div className="dp-import-settings-bar">
                  <div>
                    <h4>{t('importhub.pre_save_validation', 'Pre-saving Validation & Inline Grid Editor')}</h4>
                    <p className="text-xs text-slate-400 mt-1">{t('importhub.pre_save_validation_desc', 'Double click any cell to fix warnings. Clean records will save instantly.')}</p>
                  </div>
                  <div className="dp-duplicate-settings">
                    <label>{t('importhub.duplicate_rule', 'Duplicate Record Rule:')}</label>
                    <select value={duplicateMode} onChange={(e) => setDuplicateMode(e.target.value)}>
                      <option value="skip">{t('importhub.skip_duplicates', 'Skip duplicates (Ignore)')}</option>
                      <option value="overwrite">{t('importhub.overwrite_duplicates', 'Overwrite duplicates (Replace)')}</option>
                      <option value="merge">{t('importhub.merge_values', 'Merge quantities / balance values')}</option>
                    </select>
                  </div>
                </div>

                {progressMsg && <div className="text-emerald-400 text-sm py-2 font-bold animate-pulse">{progressMsg}</div>}

                {/* Verification Table */}
                <div className="dp-grid-wrapper">
                  <table className="dp-import-grid-table">
                    <thead>
                      <tr>
                        <th>{t('importhub.diagnosis', 'Diagnosis')}</th>
                        {schema.fields.map(f => <th key={f.key}>{f.label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {validationRows.map((vRow, rIdx) => (
                        <tr key={rIdx} className={vRow.errors.length > 0 ? 'row-error' : vRow.isDuplicate ? 'row-duplicate' : ''}>
                          <td>
                            {vRow.errors.length > 0 ? (
                              <span className="status-err-badge" title={vRow.errors.join(', ')}>
                                ❌ {vRow.errors.length} {t('importhub.errors_count', 'Errors')}
                              </span>
                            ) : vRow.isDuplicate ? (
                              <span className="status-dup-badge">⚠️ {t('importhub.duplicate_sku', 'Duplicate SKU')}</span>
                            ) : (
                              <span className="status-ok-badge">✅ {t('importhub.valid_row', 'Valid Row')}</span>
                            )}
                          </td>
                          {schema.fields.map(f => (
                            <td key={f.key}>
                              <input
                                value={vRow.data[f.key] || ''}
                                onChange={(e) => handleCellGridEdit(rIdx, f.key, e.target.value)}
                                className="dp-grid-cell-input"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="dp-import-actions mt-6">
                  <button className="ob-btn ob-btn--ghost" onClick={() => setUploadStep(2)}>{t('common.back')}</button>
                  <button
                    className="ob-btn ob-btn--primary"
                    disabled={validationRows.some(vRow => vRow.errors.length > 0)}
                    onClick={commitImportData}
                  >
                    {t('importhub.commit_rows', 'Commit {{count}} Rows to Database', { count: validationRows.filter(vRow => vRow.errors.length === 0).length })}
                  </button>
                </div>
              </div>
            )}

            {uploadStep === 4 && (
              <div className="dp-import-success-panel animate-scale-in">
                <span className="dp-success-icon">🎉</span>
                <h3>{t('importhub.saved_success', 'Records Saved Successfully!')}</h3>
                <p>{t('importhub.saved_success_desc', 'All metrics, sales graphs, and reorder alerts have been updated instantly.')}</p>
                <button className="ob-btn ob-btn--primary mt-6" onClick={() => setUploadStep(1)}>
                  {t('importhub.import_another', 'Import Another Spreadsheet')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manual Entries Tailored Form */}
        {workspaceTab === 'manual' && (
          <form className="dp-import-manual-form animate-fade-in" onSubmit={handleManualFormSubmit}>
            <h3 className="text-sm font-bold text-slate-300 mb-4">{t('importhub.record_manually', 'Record details manually')}</h3>
            
            {progressMsg && <div className="text-emerald-400 text-sm py-2 font-bold animate-pulse mb-3">{progressMsg}</div>}

            <div className="dp-manual-fields-grid">
              {schema.fields.map(f => (
                <div key={f.key} className="ob-field">
                  <label className="ob-field__label">
                    {f.label} {f.required && <span className="text-red-400">*</span>}
                  </label>
                  {f.type === 'select' ? (
                    <select
                      value={manualFormValues[f.key] || ''}
                      onChange={(e) => handleManualFormChange(f.key, e.target.value)}
                      className={`ob-field__input ${formErrors[f.key] ? 'ob-field__input--error' : ''}`}
                    >
                      <option value="">-- {t('importhub.choose_category', 'Choose Category')} --</option>
                      {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={f.type}
                      value={manualFormValues[f.key] || ''}
                      onChange={(e) => handleManualFormChange(f.key, e.target.value)}
                      className={`ob-field__input ${formErrors[f.key] ? 'ob-field__input--error' : ''}`}
                    />
                  )}
                  {formErrors[f.key] && <p className="ob-field__error">{formErrors[f.key]}</p>}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                className="ob-btn ob-btn--ghost"
                disabled={!!progressMsg}
                onClick={() => {
                  const resetVals = {};
                  schema.fields.forEach(f => { resetVals[f.key] = ''; });
                  setManualFormValues(resetVals);
                }}
              >
                {t('common.clear_form', 'Clear Form')}
              </button>
              <button type="submit" className="ob-btn ob-btn--primary" disabled={!!progressMsg}>
                {progressMsg ? t('common.saving', 'Saving...') : t('common.save_entry', 'Save Entry')}
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: History & Undo Rollbacks */}
        {workspaceTab === 'history' && (
          <div className="dp-import-history-tab animate-fade-in">
            <h3 className="text-sm font-bold text-slate-300 mb-4">{t('importhub.activity_rollback_logs', 'Activity Logs & Rollback Logs')}</h3>
            
            {importHistory.filter(h => h.module === activeModule).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                {t('importhub.no_imports', 'No imports recorded for this module yet.')}
              </div>
            ) : (
              <div className="dp-history-list">
                {importHistory.filter(h => h.module === activeModule).map(h => (
                  <div key={h.id} className="dp-history-item">
                    <div className="flex items-center gap-3">
                      <span className="text-emerald-400">✓</span>
                      <div>
                        <strong>{t('importhub.records_imported', '{{count}} Records Imported', { count: h.count })}</strong>
                        <span className="dp-history-time">
                          {t('settings.profile.state', 'on')} {new Date(h.date).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <button className="ob-btn ob-btn--ghost text-xs text-red-400 hover:bg-red-500/20" onClick={() => handleUndoImport(h.id)}>
                      ↩️ {t('importhub.rollback', 'Rollback (Undo)')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
