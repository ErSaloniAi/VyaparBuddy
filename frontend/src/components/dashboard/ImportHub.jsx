import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';

export default function ImportHub({ onImportSuccess }) {
  const { t } = useTranslation();

  // ─── 12 Import Modules — Plain-language labels for shopkeepers ─────────────
  const SCHEMAS = {
    products: {
      label: t('importhub.items.products', 'Your products & stock'),
      icon: '📦',
      desc: t('importhub.items.products_desc', 'Add the items you sell — name, price, and how much stock you have.'),
      tier: 1,
      fields: [
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'Product Name'), required: true, type: 'text' },
        { key: 'sku', label: t('common.sku_code', 'Product Code'), required: true, type: 'text' },
        { key: 'barcode', label: t('common.barcode', 'Barcode'), required: false, type: 'text' },
        { key: 'category', label: t('settings.profile.category', 'Category'), required: false, type: 'text', defaultValue: 'General' },
        { key: 'brand', label: t('common.brand', 'Brand'), required: false, type: 'text' },
        { key: 'unit', label: t('common.unit', 'Unit'), required: false, type: 'text', defaultValue: 'pcs' },
        { key: 'cost_price', label: t('common.cost_price', 'What you pay (₹)'), required: true, type: 'number' },
        { key: 'selling_price', label: t('common.selling_price', 'What you charge (₹)'), required: true, type: 'number' },
        { key: 'stock_quantity', label: t('common.stock', 'How many in stock'), required: false, type: 'number', defaultValue: 0 },
        { key: 'min_stock', label: t('common.min_stock', 'Alert me when below'), required: false, type: 'number', defaultValue: 5 },
        { key: 'supplier', label: t('common.supplier_from', 'Where you buy from'), required: false, type: 'text' },
        { key: 'location', label: t('common.location', 'Shelf / location'), required: false, type: 'text' },
      ]
    },
    sales: {
      label: t('importhub.items.sales', 'What did you sell?'),
      icon: '🧾',
      desc: t('importhub.items.sales_desc', "Record today's sales — what was sold, to whom, and how they paid."),
      tier: 1,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'invoice_number', label: t('common.bill_number', 'Bill number'), required: true, type: 'text' },
        { key: 'customer_name', label: t('common.customer_name', 'Customer name'), required: true, type: 'text', defaultValue: 'Cash Sale' },
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'What was sold'), required: true, type: 'text' },
        { key: 'qty', label: t('common.qty', 'How many'), required: true, type: 'number' },
        { key: 'selling_price', label: t('common.selling_price', 'Price each (₹)'), required: true, type: 'number' },
        { key: 'discount', label: t('common.discount', 'Discount (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'tax_rate', label: t('common.tax_rate', 'Tax %'), required: false, type: 'number', defaultValue: 18 },
        { key: 'payment_mode', label: t('settings.financials.default_mode', 'Paid by'), required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
        { key: 'total_amount', label: t('common.amount', 'Total amount (₹)'), required: true, type: 'number' },
      ]
    },
    expenses: {
      label: t('importhub.items.expenses', 'What did you spend?'),
      icon: '💸',
      desc: t('importhub.items.expenses_desc', 'Add your expenses — rent, wages, electricity, transport, anything you paid.'),
      tier: 1,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'category', label: t('settings.profile.category', 'What for'), required: true, type: 'select', options: ['Rent', 'Salary', 'Electricity', 'Internet', 'Transport', 'Marketing', 'Packaging', 'Other'] },
        { key: 'description', label: t('common.desc', 'Short note'), required: true, type: 'text' },
        { key: 'amount', label: t('common.amount', 'Amount (₹)'), required: true, type: 'number' },
        { key: 'payment_mode', label: t('settings.financials.default_mode', 'Paid by'), required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
      ]
    },
    customers: {
      label: t('manual.modules.customers.label', 'Who owes you money?'),
      icon: '👥',
      desc: t('manual.modules.customers.desc', 'Add your customers and track how much they owe you.'),
      tier: 2,
      fields: [
        { key: 'customer_name', label: t('common.customer_name', 'Customer name'), required: true, type: 'text' },
        { key: 'phone', label: t('onboarding.business_info.phone_label', 'Phone number'), required: true, type: 'text' },
        { key: 'email', label: t('settings.profile.email', 'Email'), required: false, type: 'text' },
        { key: 'address', label: t('settings.profile.address', 'Address'), required: false, type: 'text' },
        { key: 'gstin', label: t('settings.profile.gstin', 'GST number (optional)'), required: false, type: 'text' },
        { key: 'credit_limit', label: t('common.credit_limit', "Max credit you'll give (₹)"), required: false, type: 'number' },
        { key: 'opening_balance', label: t('common.opening_balance', 'How much they owe now (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    suppliers: {
      label: t('manual.modules.suppliers.label', 'Who do you owe money to?'),
      icon: '🚚',
      desc: t('manual.modules.suppliers.desc', 'Add suppliers you buy from and track what you owe them.'),
      tier: 2,
      fields: [
        { key: 'supplier_name', label: t('common.supplier_name', 'Supplier name'), required: true, type: 'text' },
        { key: 'phone', label: t('onboarding.business_info.phone_label', 'Phone number'), required: true, type: 'text' },
        { key: 'gstin', label: t('settings.profile.gstin', 'GST number (optional)'), required: false, type: 'text' },
        { key: 'email', label: t('settings.profile.email', 'Email'), required: false, type: 'text' },
        { key: 'address', label: t('settings.profile.address', 'Address'), required: false, type: 'text' },
        { key: 'opening_balance', label: t('common.opening_balance', 'How much you owe them (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    purchases: {
      label: t('common.purchase_bills', 'Stock you bought'),
      icon: '🛒',
      desc: t('manual.modules.suppliers.desc', 'Record the goods you purchased from suppliers.'),
      tier: 2,
      fields: [
        { key: 'supplier_name', label: t('common.supplier_name', 'Bought from'), required: true, type: 'text' },
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'bill_number', label: t('common.bill_number', 'Bill number'), required: true, type: 'text' },
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'What you bought'), required: true, type: 'text' },
        { key: 'qty', label: t('common.qty', 'How many'), required: true, type: 'number' },
        { key: 'cost_price', label: t('common.cost_price', 'Price each (₹)'), required: true, type: 'number' },
        { key: 'gst_rate', label: t('common.tax_rate', 'Tax %'), required: false, type: 'number', defaultValue: 18 },
        { key: 'total_amount', label: t('common.amount', 'Total paid (₹)'), required: true, type: 'number' },
      ]
    },
    payments: {
      label: t('common.payments_label', 'Payments received & given'),
      icon: '💳',
      desc: t('common.payments_desc', 'Track money coming in from customers and going out to suppliers.'),
      tier: 2,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'party_name', label: t('common.party_name', 'Who'), required: true, type: 'text' },
        { key: 'type', label: t('common.payment_type', 'Received or given'), required: true, type: 'select', options: ['payment_in', 'payment_out'] },
        { key: 'amount', label: t('common.amount', 'Amount (₹)'), required: true, type: 'number' },
        { key: 'payment_mode', label: t('settings.financials.default_mode', 'How'), required: true, type: 'select', options: ['upi', 'cash', 'bank'] },
        { key: 'ref_number', label: t('common.ref_number', 'Reference / receipt no.'), required: false, type: 'text' },
      ]
    },
    stock_movements: {
      label: t('manual.modules.opening_stock.label', 'Stock changes'),
      icon: '🔄',
      desc: t('manual.modules.opening_stock.desc', 'Record returns, damaged items, or fix stock counts.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'sku', label: t('common.sku_code', 'Product code'), required: true, type: 'text' },
        { key: 'type', label: t('common.reason', 'Why'), required: true, type: 'select', options: ['Sold', 'Returned', 'Damaged', 'Expired', 'Corrected'] },
        { key: 'qty', label: t('common.qty', 'How many (+/-)'), required: true, type: 'number' },
        { key: 'reason', label: t('common.desc', 'Note'), required: false, type: 'text' },
      ]
    },
    cashflow: {
      label: t('common.cashflow_label', 'Cash in your register'),
      icon: '💵',
      desc: t('common.cashflow_desc', 'Track how much cash you started with, received, and spent each day.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'opening_cash', label: t('common.opening_cash', 'Started with (₹)'), required: true, type: 'number' },
        { key: 'cash_in', label: t('common.cash_in', 'Cash came in (₹)'), required: true, type: 'number' },
        { key: 'cash_out', label: t('common.cash_out', 'Cash went out (₹)'), required: true, type: 'number' },
        { key: 'closing_cash', label: t('common.closing_cash', 'Ended with (₹)'), required: true, type: 'number' },
        { key: 'bank_deposit', label: t('common.bank_deposit', 'Deposited to bank (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'upi_collections', label: t('common.upi_collections', 'UPI received (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    employees: {
      label: t('manual.modules.employees.label', 'Staff & salary'),
      icon: '👷',
      desc: t('manual.modules.employees.desc', 'Keep track of your staff, their attendance, and salary payments.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'employee_name', label: t('onboarding.business_info.owner_label', 'Name'), required: true, type: 'text' },
        { key: 'attendance', label: t('common.attendance', 'Present today?'), required: true, type: 'select', options: ['Present', 'Absent', 'Leave'] },
        { key: 'salary', label: t('common.salary', 'Salary paid (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'incentives', label: t('common.bonus', 'Bonus (₹)'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    returns: {
      label: t('common.returns_label', 'Returns & refunds'),
      icon: '↩️',
      desc: t('common.returns_desc', 'Record items customers returned or items you sent back to suppliers.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'type', label: t('common.return_type', 'Who returned'), required: true, type: 'select', options: ['Customer returned', 'Sent back to supplier'] },
        { key: 'invoice_ref', label: t('common.original_bill', 'Original bill no.'), required: true, type: 'text' },
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'Product'), required: true, type: 'text' },
        { key: 'qty', label: t('common.qty', 'How many'), required: true, type: 'number' },
        { key: 'refund_amount', label: t('common.refund_amount', 'Refund amount (₹)'), required: true, type: 'number' },
      ]
    },
    business_summary: {
      label: t('common.daily_summary', 'Daily summary'),
      icon: '📊',
      desc: t('common.daily_summary_desc', 'Log your end-of-day totals — how many customers, total sales, profit.'),
      tier: 3,
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date' },
        { key: 'total_orders', label: t('common.total_sales_count', 'How many sales'), required: true, type: 'number' },
        { key: 'customers_served', label: t('common.customers_served', 'Customers served'), required: true, type: 'number' },
        { key: 'revenue', label: t('common.total_sales', 'Total sales (₹)'), required: true, type: 'number' },
        { key: 'profit', label: t('common.profit', 'Profit (₹)'), required: true, type: 'number' },
        { key: 'loss', label: t('common.loss', 'Loss (₹)'), required: false, type: 'number', defaultValue: 0 },
        { key: 'pending_orders', label: t('common.pending_orders', 'Pending orders'), required: false, type: 'number', defaultValue: 0 },
      ]
    }
  };

  // ─── Tier definitions for progressive disclosure ─────────────────────────────
  const TIER_CONFIG = {
    1: { title: t('importhub.tier1_title', 'Start here — the essentials'), subtitle: t('importhub.tier1_subtitle', "These are the things you'll use every day.") },
    2: { title: t('importhub.tier2_title', 'People & payments'), subtitle: t('importhub.tier2_subtitle', 'Track who owes you and who you owe.') },
    3: { title: t('importhub.tier3_title', 'Other records'), subtitle: t('importhub.tier3_subtitle', 'Useful when you need them, but not daily.') },
  };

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

  // Load history from localStorage
  useEffect(() => {
    const history = JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]');
    setImportHistory(history);
  }, [activeModule]);

  // Set default manual form values when switching modules
  useEffect(() => {
    if (activeModule) {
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
    const fields = SCHEMAS[moduleKey].fields.map(f => f.label);
    const ws = XLSX.utils.aoa_to_sheet([fields]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, `VyaparBuddy_${moduleKey}_Template.xlsx`);
  };

  // Helper: get record count for a module
  const getRecordCount = (moduleKey) => {
    if (['products', 'customers', 'suppliers', 'expenses'].includes(moduleKey)) {
      return manualDataService.getRecords(moduleKey).length;
    }
    const entries = dashboardService.getTodayEntries();
    if (moduleKey === 'sales') return entries.filter(e => e.type === 'sale').length;
    if (moduleKey === 'purchases') return entries.filter(e => e.type === 'purchase').length;
    return importHistory.filter(h => h.module === moduleKey).reduce((sum, h) => sum + h.count, 0);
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

  // Column auto matcher
  const autoMapColumns = (fileHeaders) => {
    const newMapping = {};
    schema.fields.forEach(field => {
      const matched = fileHeaders.find(h => {
        const hClean = h.toLowerCase().replace(/[\s_-]/g, '');
        const keyClean = field.key.toLowerCase().replace(/[\s_-]/g, '');
        const lblClean = field.label.toLowerCase().replace(/[\s_-]/g, '');
        return hClean === keyClean || hClean === lblClean || hClean.includes(keyClean);
      });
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
        data[field.key] = h ? String(row[h] || '').trim() : (field.defaultValue !== undefined ? String(field.defaultValue) : '');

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
        // Warn if product is missing in catalog
        const hasProd = localProducts.some(p => p.product_name.toLowerCase() === data.product_name.toLowerCase());
        if (!hasProd) {
          errors.push('Product name not found in catalog');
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

  // ─── Commit Import & Recalculate Dashboard ─────────────────────────────────
  const commitImportData = () => {
    setProgressMsg('Processing records...');
    const savedRecords = [];
    const localProducts = manualDataService.getRecords('products');
    const localCustomers = manualDataService.getRecords('customers');
    const localSuppliers = manualDataService.getRecords('suppliers');

    validationRows.forEach(row => {
      // Don't import rows with errors
      if (row.errors.length > 0) return;

      const record = { ...row.data };
      record.id = 'rec_' + Math.floor(100000 + Math.random() * 900000);

      // Handle duplicate checks
      if (row.isDuplicate) {
        if (duplicateMode === 'skip') return;
        if (duplicateMode === 'overwrite') {
          // Overwrite logic
          if (activeModule === 'products') {
            const idx = localProducts.findIndex(p => p.sku === record.sku);
            if (idx !== -1) localProducts[idx] = { ...localProducts[idx], ...record };
          }
          if (activeModule === 'customers') {
            const idx = localCustomers.findIndex(c => c.phone === record.phone);
            if (idx !== -1) localCustomers[idx] = { ...localCustomers[idx], ...record };
          }
          if (activeModule === 'suppliers') {
            const idx = localSuppliers.findIndex(s => s.phone === record.phone);
            if (idx !== -1) localSuppliers[idx] = { ...localSuppliers[idx], ...record };
          }
          savedRecords.push(record);
          return;
        }
        if (duplicateMode === 'merge') {
          // Add stocks or merge values
          if (activeModule === 'products') {
            const idx = localProducts.findIndex(p => p.sku === record.sku);
            if (idx !== -1) {
              localProducts[idx].stock_quantity = (parseFloat(localProducts[idx].stock_quantity) || 0) + (parseFloat(record.stock_quantity) || 0);
            }
          }
          if (activeModule === 'customers') {
            const idx = localCustomers.findIndex(c => c.phone === record.phone);
            if (idx !== -1) {
              localCustomers[idx].opening_balance = (parseFloat(localCustomers[idx].opening_balance) || 0) + (parseFloat(record.opening_balance) || 0);
            }
          }
          savedRecords.push(record);
          return;
        }
      }

      // Add as new record
      if (activeModule === 'products') {
        manualDataService.saveRecord('products', record);
      } else if (activeModule === 'customers') {
        manualDataService.saveRecord('customers', record);
      } else if (activeModule === 'suppliers') {
        manualDataService.saveRecord('suppliers', record);
      } else if (activeModule === 'expenses') {
        manualDataService.saveRecord('expenses', record);
        dashboardService.saveEntry('expense', parseFloat(record.amount) || 0, `Expense: ${record.category} (${record.description})`);
      } else if (activeModule === 'sales') {
        // Save to dashboard transactions log
        dashboardService.saveEntry('sale', parseFloat(record.total_amount) || 0, `Sale Invoice ${record.invoice_number} to ${record.customer_name}`);
        // De-stock item if matches in catalog
        const match = localProducts.find(p => p.product_name.toLowerCase() === record.product_name.toLowerCase());
        if (match) {
          match.stock_quantity = Math.max(0, (parseFloat(match.stock_quantity) || 0) - (parseFloat(record.qty) || 0));
        }
      } else if (activeModule === 'purchases') {
        dashboardService.saveEntry('purchase', parseFloat(record.total_amount) || 0, `Procured ${record.qty}x ${record.product_name} from ${record.supplier_name}`);
        // Add to inventory if matches
        const match = localProducts.find(p => p.product_name.toLowerCase() === record.product_name.toLowerCase());
        if (match) {
          match.stock_quantity = (parseFloat(match.stock_quantity) || 0) + (parseFloat(record.qty) || 0);
        }
      } else if (activeModule === 'payments') {
        dashboardService.saveEntry(record.type, parseFloat(record.amount) || 0, `Payment details logged for ${record.party_name}`);
      }

      savedRecords.push(record);
    });

    // Save catalog overwrites
    if (activeModule === 'products') localStorage.setItem('vyaparbuddy_products', JSON.stringify(localProducts));
    if (activeModule === 'customers') localStorage.setItem('vyaparbuddy_customers', JSON.stringify(localCustomers));
    if (activeModule === 'suppliers') localStorage.setItem('vyaparbuddy_suppliers', JSON.stringify(localSuppliers));

    // Save this history log entry
    const newLog = {
      id: 'import_' + Date.now(),
      module: activeModule,
      date: new Date().toISOString(),
      count: savedRecords.length,
      records: savedRecords,
    };

    const updatedHistory = [newLog, ...importHistory];
    localStorage.setItem('vyaparbuddy_import_history', JSON.stringify(updatedHistory));
    setImportHistory(updatedHistory);

    setProgressMsg('');
    setUploadStep(4);
    if (onImportSuccess) {
      onImportSuccess(`${savedRecords.length} records processed in ${schema.label}.`);
    }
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
          // Remove from expenses manual list & dashboard transactions
          manualDataService.deleteRecord('expenses', record.id);
          const entries = dashboardService.getTodayEntries();
          const matchEnt = entries.find(e => e.amount === parseFloat(record.amount) && e.type === 'expense');
          if (matchEnt) dashboardService.deleteEntry(matchEnt.id);
        } else if (batch.module === 'sales') {
          const entries = dashboardService.getTodayEntries();
          const matchEnt = entries.find(e => e.amount === parseFloat(record.total_amount) && e.type === 'sale');
          if (matchEnt) dashboardService.deleteEntry(matchEnt.id);
          // Restore inventory stock
          const match = localProducts.find(p => p.product_name.toLowerCase() === record.product_name.toLowerCase());
          if (match) {
            match.stock_quantity = (parseFloat(match.stock_quantity) || 0) + (parseFloat(record.qty) || 0);
          }
        }
      });

      if (batch.module === 'products') localStorage.setItem('vyaparbuddy_products', JSON.stringify(localProducts));
      if (batch.module === 'customers') localStorage.setItem('vyaparbuddy_customers', JSON.stringify(localCustomers));
      if (batch.module === 'suppliers') localStorage.setItem('vyaparbuddy_suppliers', JSON.stringify(localSuppliers));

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

  const handleManualFormSubmit = (e) => {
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

    // Prepare mock mapping validation table containing 1 manual row to trigger standard pre-commit validation logic
    setParsedData([manualFormValues]);
    const mockMapping = {};
    schema.fields.forEach(f => { mockMapping[f.key] = f.key; });
    setMapping(mockMapping);

    // Call standard pre-commit verification grid
    setValidationRows([{
      originalIndex: 0,
      data: manualFormValues,
      errors: [],
      isDuplicate: false,
    }]);
    setUploadStep(3);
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
                <h4>{t('importhub.schema_mapping', 'Dynamic Schema Column Mapping')}</h4>
                <p className="text-xs text-slate-400 mb-4">{t('importhub.schema_mapping_desc', 'Confirm or adjust how spreadsheet headers match VyaparBuddy fields.')}</p>

                <div className="dp-mapping-grid">
                  <div className="dp-mapping-header-row">
                    <span>{t('importhub.field_schema', 'VyaparBuddy Schema Field')}</span>
                    <span>{t('importhub.column_match', 'Excel Column Match')}</span>
                  </div>
                  {schema.fields.map(f => (
                    <div key={f.key} className="dp-mapping-row">
                      <div className="dp-mapping-field-info">
                        <strong>{f.label}</strong>
                        {f.required && <span className="text-red-400 ml-1">*</span>}
                      </div>
                      <select
                        value={mapping[f.key]}
                        onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                        className="ob-field__input"
                      >
                        <option value="">-- {t('importhub.ignore_unmapped', 'Ignore / Not Mapped')} --</option>
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="dp-import-actions mt-6">
                  <button className="ob-btn ob-btn--ghost" onClick={() => setUploadStep(1)}>{t('common.back')}</button>
                  <button className="ob-btn ob-btn--primary" onClick={validateImportData}>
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
                onClick={() => {
                  const resetVals = {};
                  schema.fields.forEach(f => { resetVals[f.key] = ''; });
                  setManualFormValues(resetVals);
                }}
              >
                {t('common.clear_form', 'Clear Form')}
              </button>
              <button type="submit" className="ob-btn ob-btn--primary">
                {t('common.verify_save', 'Verify & Save Entry')}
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
