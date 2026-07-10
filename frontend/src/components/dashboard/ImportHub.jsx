import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';

// ─── 12 Import Modules Configuration ──────────────────────────────────────────
const SCHEMAS = {
  products: {
    label: 'Products & Inventory',
    icon: '📦',
    desc: 'Import product catalog, SKUs, barcodes, selling prices, tax rates, reorder thresholds, and location details.',
    fields: [
      { key: 'product_name', label: 'Product Name', required: true, type: 'text' },
      { key: 'sku', label: 'SKU Code', required: true, type: 'text' },
      { key: 'barcode', label: 'Barcode', required: false, type: 'text' },
      { key: 'category', label: 'Category', required: false, type: 'text', defaultValue: 'General' },
      { key: 'brand', label: 'Brand', required: false, type: 'text' },
      { key: 'unit', label: 'Unit', required: false, type: 'text', defaultValue: 'pcs' },
      { key: 'cost_price', label: 'Purchase Cost (₹)', required: true, type: 'number' },
      { key: 'selling_price', label: 'Selling Price (₹)', required: true, type: 'number' },
      { key: 'stock_quantity', label: 'Opening Stock', required: false, type: 'number', defaultValue: 0 },
      { key: 'min_stock', label: 'Min Stock Level', required: false, type: 'number', defaultValue: 5 },
      { key: 'supplier', label: 'Preferred Supplier', required: false, type: 'text' },
      { key: 'location', label: 'Warehouse / Shelf Location', required: false, type: 'text' },
    ]
  },
  sales: {
    label: 'Daily Sales Ledger',
    icon: '🧾',
    desc: 'Import transaction invoices, item counts, billing summaries, payment modes, and customer credit logs.',
    fields: [
      { key: 'date', label: 'Invoice Date', required: true, type: 'date' },
      { key: 'invoice_number', label: 'Invoice Number', required: true, type: 'text' },
      { key: 'customer_name', label: 'Customer Name', required: true, type: 'text', defaultValue: 'Cash Sale' },
      { key: 'product_name', label: 'Product Sold', required: true, type: 'text' },
      { key: 'qty', label: 'Quantity Sold', required: true, type: 'number' },
      { key: 'selling_price', label: 'Selling Rate (₹)', required: true, type: 'number' },
      { key: 'discount', label: 'Discount Amount (₹)', required: false, type: 'number', defaultValue: 0 },
      { key: 'tax_rate', label: 'GST Tax %', required: false, type: 'number', defaultValue: 18 },
      { key: 'payment_mode', label: 'Payment Mode', required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
      { key: 'total_amount', label: 'Total Paid (₹)', required: true, type: 'number' },
    ]
  },
  expenses: {
    label: 'Today\'s Expenses Log',
    icon: '💸',
    desc: 'Import recurring costs (rent, wages, transport, bills) to reconcile your profit margins.',
    fields: [
      { key: 'date', label: 'Expense Date', required: true, type: 'date' },
      { key: 'category', label: 'Expense Category', required: true, type: 'select', options: ['Rent', 'Salary', 'Electricity', 'Internet', 'Transport', 'Marketing', 'Packaging', 'Other'] },
      { key: 'description', label: 'Description', required: true, type: 'text' },
      { key: 'amount', label: 'Amount (₹)', required: true, type: 'number' },
      { key: 'payment_mode', label: 'Payment Mode', required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
    ]
  },
  purchases: {
    label: 'Purchase Bills Ledger',
    icon: '🛒',
    desc: 'Import stock procurement, vendor raw material bills, shipping charges, and GST tax codes.',
    fields: [
      { key: 'supplier_name', label: 'Supplier Name', required: true, type: 'text' },
      { key: 'date', label: 'Purchase Date', required: true, type: 'date' },
      { key: 'bill_number', label: 'Bill/Invoice Number', required: true, type: 'text' },
      { key: 'product_name', label: 'Product Purchased', required: true, type: 'text' },
      { key: 'qty', label: 'Quantity Purchased', required: true, type: 'number' },
      { key: 'cost_price', label: 'Purchase Price (₹)', required: true, type: 'number' },
      { key: 'gst_rate', label: 'GST Tax %', required: false, type: 'number', defaultValue: 18 },
      { key: 'total_amount', label: 'Total Paid (₹)', required: true, type: 'number' },
    ]
  },
  customers: {
    label: 'Customer Ledger',
    icon: '👥',
    desc: 'Import customer directories, addresses, GSTIN numbers, outstanding dues, and credit limits.',
    fields: [
      { key: 'customer_name', label: 'Customer Name', required: true, type: 'text' },
      { key: 'phone', label: 'Mobile Number', required: true, type: 'text' },
      { key: 'email', label: 'Email Address', required: false, type: 'text' },
      { key: 'address', label: 'Billing Address', required: false, type: 'text' },
      { key: 'gstin', label: 'GST Number', required: false, type: 'text' },
      { key: 'credit_limit', label: 'Credit Limit (₹)', required: false, type: 'number' },
      { key: 'opening_balance', label: 'Outstanding Balance (₹)', required: false, type: 'number', defaultValue: 0 },
    ]
  },
  suppliers: {
    label: 'Suppliers Ledger',
    icon: '🚚',
    desc: 'Import preferred vendors, contact records, tax codes, and outstanding payable balances.',
    fields: [
      { key: 'supplier_name', label: 'Supplier Name', required: true, type: 'text' },
      { key: 'phone', label: 'Contact Phone', required: true, type: 'text' },
      { key: 'gstin', label: 'GST Number', required: false, type: 'text' },
      { key: 'email', label: 'Email Address', required: false, type: 'text' },
      { key: 'address', label: 'Address', required: false, type: 'text' },
      { key: 'opening_balance', label: 'Outstanding Payable (₹)', required: false, type: 'number', defaultValue: 0 },
    ]
  },
  payments: {
    label: 'Payments & Collections',
    icon: '💳',
    desc: 'Import daily collections, due accounts clearing, supplier payouts, and partial payments.',
    fields: [
      { key: 'date', label: 'Payment Date', required: true, type: 'date' },
      { key: 'party_name', label: 'Party/Person Name', required: true, type: 'text' },
      { key: 'type', label: 'Payment Type', required: true, type: 'select', options: ['payment_in', 'payment_out'] },
      { key: 'amount', label: 'Amount (₹)', required: true, type: 'number' },
      { key: 'payment_mode', label: 'Payment Mode', required: true, type: 'select', options: ['upi', 'cash', 'bank'] },
      { key: 'ref_number', label: 'Ref/Receipt Number', required: false, type: 'text' },
    ]
  },
  stock_movements: {
    label: 'Inventory Stock Movement',
    icon: '🔄',
    desc: 'Import stock changes due to returns, damages, shelf expiration, or manual inventory corrections.',
    fields: [
      { key: 'date', label: 'Movement Date', required: true, type: 'date' },
      { key: 'sku', label: 'Product SKU', required: true, type: 'text' },
      { key: 'type', label: 'Movement Type', required: true, type: 'select', options: ['Sold', 'Returned', 'Damaged', 'Expired', 'Corrected'] },
      { key: 'qty', label: 'Quantity Change (+/-)', required: true, type: 'number' },
      { key: 'reason', label: 'Reason/Remarks', required: false, type: 'text' },
    ]
  },
  cashflow: {
    label: 'Daily Cash Flow Logs',
    icon: '💵',
    desc: 'Import daily bank deposits, UPI collections, drawer cash balances, and closing figures.',
    fields: [
      { key: 'date', label: 'Date', required: true, type: 'date' },
      { key: 'opening_cash', label: 'Opening Cash (₹)', required: true, type: 'number' },
      { key: 'cash_in', label: 'Cash In (₹)', required: true, type: 'number' },
      { key: 'cash_out', label: 'Cash Out (₹)', required: true, type: 'number' },
      { key: 'closing_cash', label: 'Closing Cash (₹)', required: true, type: 'number' },
      { key: 'bank_deposit', label: 'Bank Deposit (₹)', required: false, type: 'number', defaultValue: 0 },
      { key: 'upi_collections', label: 'UPI Collections (₹)', required: false, type: 'number', defaultValue: 0 },
    ]
  },
  employees: {
    label: 'Employee Log & Payroll',
    icon: '👷',
    desc: 'Import workforce lists, daily attendance records, base salaries, and performance bonuses.',
    fields: [
      { key: 'date', label: 'Record Date', required: true, type: 'date' },
      { key: 'employee_name', label: 'Employee Name', required: true, type: 'text' },
      { key: 'attendance', label: 'Attendance', required: true, type: 'select', options: ['Present', 'Absent', 'Leave'] },
      { key: 'salary', label: 'Salary Paid (₹)', required: false, type: 'number', defaultValue: 0 },
      { key: 'incentives', label: 'Incentives (₹)', required: false, type: 'number', defaultValue: 0 },
    ]
  },
  returns: {
    label: 'Returns & Refunds',
    icon: '↩️',
    desc: 'Import customer returns, purchase chargebacks, refund amounts, and quantities.',
    fields: [
      { key: 'date', label: 'Return Date', required: true, type: 'date' },
      { key: 'type', label: 'Return Type', required: true, type: 'select', options: ['Sales Return', 'Purchase Return'] },
      { key: 'invoice_ref', label: 'Invoice/Bill Ref', required: true, type: 'text' },
      { key: 'product_name', label: 'Product Name', required: true, type: 'text' },
      { key: 'qty', label: 'Returned Qty', required: true, type: 'number' },
      { key: 'refund_amount', label: 'Refund Amount (₹)', required: true, type: 'number' },
    ]
  },
  business_summary: {
    label: 'Daily Business Summary',
    icon: '📊',
    desc: 'Import end-of-day revenue summaries, order counts, and net growth targets.',
    fields: [
      { key: 'date', label: 'Date', required: true, type: 'date' },
      { key: 'total_orders', label: 'Total Orders Count', required: true, type: 'number' },
      { key: 'customers_served', label: 'Customers Served', required: true, type: 'number' },
      { key: 'revenue', label: 'Gross Revenue (₹)', required: true, type: 'number' },
      { key: 'profit', label: 'Net Profit (₹)', required: true, type: 'number' },
      { key: 'loss', label: 'Net Loss (₹)', required: false, type: 'number', defaultValue: 0 },
      { key: 'pending_orders', label: 'Pending Orders Count', required: false, type: 'number', defaultValue: 0 },
    ]
  }
};

export default function ImportHub({ onImportSuccess }) {
  // Navigation states
  const [activeModule, setActiveModule] = useState(null); // ID of selected module card
  const [workspaceTab, setWorkspaceTab] = useState('upload'); // 'upload', 'manual', 'history'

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

  if (!activeModule) {
    // ─── Cards Overview Grid ────────────────────────────────────────────────
    return (
      <div className="dp-import-workspace animate-fade-in">
        <div className="dp-import-header">
          <div>
            <h2 className="dp-import-title">SME Data Import Center</h2>
            <p className="dp-import-subtitle">Choose a segment card to upload sheets, map columns, run validation diagnostics, or enter manual logs.</p>
          </div>
        </div>

        <div className="dp-import-cards-grid">
          {Object.entries(SCHEMAS).map(([key, mod]) => {
            const modHistory = importHistory.filter(h => h.module === key);
            const lastImportDate = modHistory.length > 0 ? new Date(modHistory[0].date).toLocaleDateString('en-IN') : 'Never';
            return (
              <div key={key} className="dp-import-module-card" onClick={() => { setActiveModule(key); setWorkspaceTab('upload'); }}>
                <div className="dp-import-card-hdr">
                  <span className="dp-import-card-icon">{mod.icon}</span>
                  <span className="dp-import-card-badge">{modHistory.length} uploads</span>
                </div>
                <h3>{mod.label}</h3>
                <p>{mod.desc}</p>
                <div className="dp-import-card-footer">
                  <span>Last Imported: {lastImportDate}</span>
                  <div className="flex gap-2">
                    <button
                      className="ob-btn ob-btn--ghost text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadTemplateDirect(key);
                      }}
                      title="Download empty Excel Template"
                    >
                      📥 Template
                    </button>
                    <button className="ob-btn ob-btn--ghost text-xs">Manage →</button>
                  </div>
                </div>
              </div>
            );
          })}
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
          ← Back to Cards
        </button>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-2xl">{schema.icon}</span>
          <div>
            <h2 className="dp-import-title">{schema.label} Workspace</h2>
            <p className="text-xs text-slate-400">Import sheets, type logs manually, or roll back past imports.</p>
          </div>
        </div>
      </div>

      {/* Workspace Navigation Tabs */}
      <div className="dp-import-tabs mt-4">
        {[
          { id: 'upload', label: '📁 CSV / Excel Import', icon: '📂' },
          { id: 'manual', label: '✍️ Manual Log Entry', icon: '📝' },
          { id: 'history', label: '⏳ Import History Log', icon: '⏱️' },
        ].map(t => (
          <button
            key={t.id}
            className={`dp-import-tab-btn ${workspaceTab === t.id ? 'dp-import-tab-btn--active' : ''}`}
            onClick={() => setWorkspaceTab(t.id)}
          >
            <span>{t.icon}</span> {t.label}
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
                  <h3>Drag &amp; Drop Excel / CSV Template here</h3>
                  <p>or click to select a spreadsheet file from your local storage</p>
                  <span className="dp-dropzone-hint">Compatible formats: .xlsx, .xls, .csv</span>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleBrowseFile}
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  style={{ display: 'none' }}
                />
                <button className="ob-btn ob-btn--ghost mt-6" onClick={downloadTemplate}>
                  📥 Download Empty Excel Template
                </button>
              </div>
            )}

            {uploadStep === 2 && (
              <div className="dp-import-mapping-panel animate-slide-up">
                <h4>Dynamic Schema Column Mapping</h4>
                <p className="text-xs text-slate-400 mb-4">Confirm or adjust how spreadsheet headers match VyaparBuddy fields.</p>

                <div className="dp-mapping-grid">
                  <div className="dp-mapping-header-row">
                    <span>VyaparBuddy Schema Field</span>
                    <span>Excel Column Match</span>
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
                        <option value="">-- Ignore / Not Mapped --</option>
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>

                <div className="dp-import-actions mt-6">
                  <button className="ob-btn ob-btn--ghost" onClick={() => setUploadStep(1)}>Back</button>
                  <button className="ob-btn ob-btn--primary" onClick={validateImportData}>
                    Validate Mapped Rows →
                  </button>
                </div>
              </div>
            )}

            {uploadStep === 3 && (
              <div className="dp-import-validation-panel animate-slide-up">
                <div className="dp-import-settings-bar">
                  <div>
                    <h4>Pre-saving Validation &amp; Inline Grid Editor</h4>
                    <p className="text-xs text-slate-400 mt-1">Double click any cell to fix warnings. Clean records will save instantly.</p>
                  </div>
                  <div className="dp-duplicate-settings">
                    <label>Duplicate Record Rule:</label>
                    <select value={duplicateMode} onChange={(e) => setDuplicateMode(e.target.value)}>
                      <option value="skip">Skip duplicates (Ignore)</option>
                      <option value="overwrite">Overwrite duplicates (Replace)</option>
                      <option value="merge">Merge quantities / balance values</option>
                    </select>
                  </div>
                </div>

                {progressMsg && <div className="text-emerald-400 text-sm py-2 font-bold animate-pulse">{progressMsg}</div>}

                {/* Verification Table */}
                <div className="dp-grid-wrapper">
                  <table className="dp-import-grid-table">
                    <thead>
                      <tr>
                        <th>Diagnosis</th>
                        {schema.fields.map(f => <th key={f.key}>{f.label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {validationRows.map((row, rIdx) => (
                        <tr key={rIdx} className={row.errors.length > 0 ? 'row-error' : row.isDuplicate ? 'row-duplicate' : ''}>
                          <td>
                            {row.errors.length > 0 ? (
                              <span className="status-err-badge" title={row.errors.join(', ')}>
                                ❌ {row.errors.length} Errors
                              </span>
                            ) : row.isDuplicate ? (
                              <span className="status-dup-badge">⚠️ Duplicate SKU</span>
                            ) : (
                              <span className="status-ok-badge">✅ Valid Row</span>
                            )}
                          </td>
                          {schema.fields.map(f => (
                            <td key={f.key}>
                              <input
                                value={row.data[f.key] || ''}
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
                  <button className="ob-btn ob-btn--ghost" onClick={() => setUploadStep(2)}>Back</button>
                  <button
                    className="ob-btn ob-btn--primary"
                    disabled={validationRows.some(r => r.errors.length > 0)}
                    onClick={commitImportData}
                  >
                    Commit {validationRows.filter(r => r.errors.length === 0).length} Rows to Database
                  </button>
                </div>
              </div>
            )}

            {uploadStep === 4 && (
              <div className="dp-import-success-panel animate-scale-in">
                <span className="dp-success-icon">🎉</span>
                <h3>Records Saved Successfully!</h3>
                <p>All metrics, sales graphs, and reorder alerts have been updated instantly.</p>
                <button className="ob-btn ob-btn--primary mt-6" onClick={() => setUploadStep(1)}>
                  Import Another Spreadsheet
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manual Entries Tailored Form */}
        {workspaceTab === 'manual' && (
          <form className="dp-import-manual-form animate-fade-in" onSubmit={handleManualFormSubmit}>
            <h3 className="text-sm font-bold text-slate-300 mb-4">Record details manually</h3>
            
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
                      <option value="">-- Choose Category --</option>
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
                Clear Form
              </button>
              <button type="submit" className="ob-btn ob-btn--primary">
                Verify &amp; Save Entry
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: History & Undo Rollbacks */}
        {workspaceTab === 'history' && (
          <div className="dp-import-history-tab animate-fade-in">
            <h3 className="text-sm font-bold text-slate-300 mb-4">Activity Logs &amp; Rollback Logs</h3>
            
            {importHistory.filter(h => h.module === activeModule).length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                No imports recorded for this module yet.
              </div>
            ) : (
              <div className="dp-history-list">
                {importHistory.filter(h => h.module === activeModule).map(h => (
                  <div key={h.id} className="dp-history-item">
                    <div className="flex items-center gap-3">
                      <span className="text-emerald-400">✓</span>
                      <div>
                        <strong>{h.count} Records Imported</strong>
                        <span className="dp-history-time">
                          on {new Date(h.date).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <button className="ob-btn ob-btn--ghost text-xs text-red-400 hover:bg-red-500/20" onClick={() => handleUndoImport(h.id)}>
                      ↩️ Rollback (Undo)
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
