/**
 * VyaparBuddy — Import Service
 *
 * Handles file parsing (XLSX, CSV), column detection, auto-mapping,
 * validation, and localStorage persistence.
 * All business logic lives here — components only render UI.
 */

const STORAGE_PREFIX = 'vyaparbuddy_imported_';

// ─── Field Schemas ──────────────────────────────────────────────────────────

const FIELD_SCHEMAS = {
  products: {
    label: 'Products',
    icon: '📦',
    fields: [
      { key: 'product_name', label: 'Product Name', required: true, type: 'text',
        aliases: ['product name', 'item name', 'name', 'product', 'item', 'description', 'title', 'उत्पाद का नाम', 'सामान का नाम', 'वस्तु का नाम', 'વસ્તુનું નામ', 'પ્રોડક્ટનું નામ'] },
      { key: 'sku', label: 'SKU / Code', required: false, type: 'text',
        aliases: ['sku', 'code', 'item code', 'product code', 'barcode', 'article no', 'part no', 'कोड', 'एसकेयू', 'કોડ'] },
      { key: 'category', label: 'Category', required: false, type: 'text',
        aliases: ['category', 'group', 'type', 'product type', 'item group', 'class', 'श्रेणी', 'वर्ग', 'કેટેગરી'] },
      { key: 'selling_price', label: 'Selling Price', required: false, type: 'number',
        aliases: ['price', 'selling price', 'mrp', 'rate', 'unit price', 'sp', 'sale price', 'बिक्री मूल्य', 'मूल्य', 'दर', 'કિંમત', 'વેચાણ કિંમત'] },
      { key: 'cost_price', label: 'Cost Price', required: false, type: 'number',
        aliases: ['cost', 'cost price', 'purchase price', 'cp', 'buying price', 'buy price', 'खरीद मूल्य', 'लागत', 'ખરીદ કિંમત'] },
      { key: 'stock_quantity', label: 'Stock Quantity', required: false, type: 'number',
        aliases: ['stock', 'quantity', 'qty', 'opening stock', 'current stock', 'inventory', 'balance', 'मात्रा', 'स्टॉक', 'જથ્થો', 'સ્ટોક'] },
      { key: 'unit', label: 'Unit', required: false, type: 'text',
        aliases: ['unit', 'uom', 'unit of measure', 'measurement', 'packing', 'इकाई', 'माप', 'એકમ'] },
      { key: 'hsn_code', label: 'HSN Code', required: false, type: 'text',
        aliases: ['hsn', 'hsn code', 'sac', 'sac code', 'hsn/sac', 'एचएसएन'] },
      { key: 'tax_rate', label: 'Tax Rate (%)', required: false, type: 'number',
        aliases: ['tax', 'tax rate', 'gst', 'gst rate', 'tax %', 'gst %', 'vat', 'कर', 'जीएसटी'] },
      { key: 'description', label: 'Description', required: false, type: 'text',
        aliases: ['description', 'details', 'notes', 'remarks', 'info', 'विवरण', 'विગત'] },
    ],
  },
  customers: {
    label: 'Customers',
    icon: '👥',
    fields: [
      { key: 'customer_name', label: 'Customer Name', required: true, type: 'text',
        aliases: ['customer name', 'name', 'customer', 'party name', 'buyer', 'client', 'ग्राहक का नाम', 'ग्राहक', 'पार्टी नाम', 'ગ્રાહકનું નામ', 'ગ્રાહક'] },
      { key: 'phone', label: 'Phone', required: false, type: 'phone',
        aliases: ['phone', 'mobile', 'contact', 'phone number', 'mobile number', 'cell', 'फोन', 'मोबाइल', 'સંપર્ક', 'મોબાઇલ'] },
      { key: 'email', label: 'Email', required: false, type: 'email',
        aliases: ['email', 'e-mail', 'email address', 'mail', 'ईमेल', 'ઈમેઈલ'] },
      { key: 'address', label: 'Address', required: false, type: 'text',
        aliases: ['address', 'street', 'location', 'addr', 'पता', 'सरનામું'] },
      { key: 'city', label: 'City', required: false, type: 'text',
        aliases: ['city', 'town', 'place', 'शहर', 'ગામ'] },
      { key: 'state', label: 'State', required: false, type: 'text',
        aliases: ['state', 'province', 'region', 'राज्य', 'રાજ્ય'] },
      { key: 'gstin', label: 'GSTIN', required: false, type: 'gstin',
        aliases: ['gstin', 'gst no', 'gst number', 'gst', 'tin', 'जीएसटी नंबर'] },
      { key: 'opening_balance', label: 'Opening Balance', required: false, type: 'number',
        aliases: ['balance', 'opening balance', 'due', 'outstanding', 'amount due', 'बकाया', 'उधारी', 'ઉધારી', 'બાકી'] },
    ],
  },
  suppliers: {
    label: 'Suppliers',
    icon: '🚚',
    fields: [
      { key: 'supplier_name', label: 'Supplier Name', required: true, type: 'text',
        aliases: ['supplier name', 'name', 'supplier', 'vendor', 'party name', 'seller', 'सप्लायर का नाम', 'विक्रेता', 'વેપારીનું નામ', 'સપ્લાયર'] },
      { key: 'phone', label: 'Phone', required: false, type: 'phone',
        aliases: ['phone', 'mobile', 'contact', 'phone number', 'mobile number', 'फोन', 'मोबाइल', 'મોબાઇલ'] },
      { key: 'email', label: 'Email', required: false, type: 'email',
        aliases: ['email', 'e-mail', 'email address', 'ईमेल', 'ઈમેઈલ'] },
      { key: 'address', label: 'Address', required: false, type: 'text',
        aliases: ['address', 'street', 'location', 'पता', 'સરનામું'] },
      { key: 'city', label: 'City', required: false, type: 'text',
        aliases: ['city', 'town', 'शहर'] },
      { key: 'state', label: 'State', required: false, type: 'text',
        aliases: ['state', 'province', 'राज्य'] },
      { key: 'gstin', label: 'GSTIN', required: false, type: 'gstin',
        aliases: ['gstin', 'gst no', 'gst number'] },
      { key: 'opening_balance', label: 'Opening Balance', required: false, type: 'number',
        aliases: ['balance', 'opening balance', 'due', 'payable', 'बकाया', 'देय'] },
    ],
  },
  sales: {
    label: 'Sales',
    icon: '💰',
    fields: [
      { key: 'invoice_number', label: 'Invoice Number', required: false, type: 'text',
        aliases: ['invoice', 'invoice no', 'invoice number', 'bill no', 'receipt'] },
      { key: 'date', label: 'Date', required: true, type: 'date',
        aliases: ['date', 'invoice date', 'sale date', 'bill date'] },
      { key: 'customer_name', label: 'Customer', required: false, type: 'text',
        aliases: ['customer', 'buyer', 'party', 'name', 'sold to'] },
      { key: 'item_name', label: 'Item Name', required: false, type: 'text',
        aliases: ['item', 'product', 'item name', 'description'] },
      { key: 'quantity', label: 'Quantity', required: false, type: 'number',
        aliases: ['quantity', 'qty', 'units'] },
      { key: 'total', label: 'Total Amount', required: true, type: 'number',
        aliases: ['total', 'amount', 'total amount', 'net amount', 'grand total', 'value'] },
      { key: 'tax_amount', label: 'Tax Amount', required: false, type: 'number',
        aliases: ['tax', 'tax amount', 'gst amount', 'vat'] },
      { key: 'payment_status', label: 'Payment Status', required: false, type: 'text',
        aliases: ['status', 'payment', 'payment status', 'paid', 'payment mode'] },
    ],
  },
  purchases: {
    label: 'Purchases',
    icon: '🛒',
    fields: [
      { key: 'bill_number', label: 'Bill Number', required: false, type: 'text',
        aliases: ['bill no', 'bill number', 'invoice', 'po number', 'reference'] },
      { key: 'date', label: 'Date', required: true, type: 'date',
        aliases: ['date', 'bill date', 'purchase date', 'po date'] },
      { key: 'supplier_name', label: 'Supplier', required: false, type: 'text',
        aliases: ['supplier', 'vendor', 'party', 'name', 'bought from'] },
      { key: 'item_name', label: 'Item Name', required: false, type: 'text',
        aliases: ['item', 'product', 'item name', 'description'] },
      { key: 'quantity', label: 'Quantity', required: false, type: 'number',
        aliases: ['quantity', 'qty', 'units'] },
      { key: 'total', label: 'Total Amount', required: true, type: 'number',
        aliases: ['total', 'amount', 'total amount', 'net amount', 'value'] },
      { key: 'tax_amount', label: 'Tax Amount', required: false, type: 'number',
        aliases: ['tax', 'tax amount', 'gst'] },
      { key: 'payment_status', label: 'Payment Status', required: false, type: 'text',
        aliases: ['status', 'payment', 'payment status'] },
    ],
  },
  expenses: {
    label: 'Expenses',
    icon: '💸',
    fields: [
      { key: 'date', label: 'Date', required: true, type: 'date',
        aliases: ['date', 'expense date', 'payment date'] },
      { key: 'category', label: 'Category', required: false, type: 'text',
        aliases: ['category', 'type', 'expense type', 'head', 'expense head'] },
      { key: 'amount', label: 'Amount', required: true, type: 'number',
        aliases: ['amount', 'total', 'value', 'expense amount', 'cost'] },
      { key: 'description', label: 'Description', required: false, type: 'text',
        aliases: ['description', 'details', 'notes', 'remarks', 'narration', 'purpose'] },
      { key: 'payment_mode', label: 'Payment Mode', required: false, type: 'text',
        aliases: ['payment mode', 'mode', 'payment method', 'paid by', 'method'] },
      { key: 'reference', label: 'Reference', required: false, type: 'text',
        aliases: ['reference', 'ref', 'ref no', 'voucher', 'voucher no'] },
    ],
  },
};

// ─── File Parsing ───────────────────────────────────────────────────────────

async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        if (raw.length < 2) {
          reject(new Error('File appears to be empty or has no data rows.'));
          return;
        }
        const headers = raw[0].map((h) => String(h).trim());
        const rows = raw.slice(1).filter((row) => row.some((cell) => cell !== ''));
        resolve({
          headers,
          rows,
          totalRows: rows.length,
          sheetName,
          fileName: file.name,
        });
      } catch (err) {
        reject(new Error('Failed to read Excel file. Please check the file format.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsArrayBuffer(file);
  });
}

async function parseCSVFile(file) {
  const Papa = (await import('papaparse')).default;
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (results) => {
        if (results.data.length < 2) {
          reject(new Error('File appears to be empty or has no data rows.'));
          return;
        }
        const headers = results.data[0].map((h) => String(h).trim());
        const rows = results.data.slice(1).filter((row) => row.some((cell) => cell !== ''));
        resolve({
          headers,
          rows,
          totalRows: rows.length,
          fileName: file.name,
        });
      },
      error: () => reject(new Error('Failed to parse CSV file.')),
    });
  });
}

// ─── Data Type Detection ────────────────────────────────────────────────────

function detectDataType(headers) {
  const normalized = headers.map((h) => h.toLowerCase().trim());
  const scores = {};

  for (const [type, schema] of Object.entries(FIELD_SCHEMAS)) {
    let score = 0;
    for (const field of schema.fields) {
      for (const alias of field.aliases) {
        if (normalized.some((h) => h === alias || h.includes(alias))) {
          score += field.required ? 3 : 1;
          break;
        }
      }
    }
    scores[type] = score;
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (best[0][1] > 0) return best[0][0];
  return 'products'; // fallback
}

// ─── Column Auto-Mapping ────────────────────────────────────────────────────

function autoMapColumns(headers, dataType) {
  const schema = FIELD_SCHEMAS[dataType];
  if (!schema) return {};

  const mapping = {};
  const usedFields = new Set();
  const normalized = headers.map((h) => h.toLowerCase().trim());

  // First pass: exact matches
  for (let i = 0; i < headers.length; i++) {
    const header = normalized[i];
    for (const field of schema.fields) {
      if (usedFields.has(field.key)) continue;
      if (field.aliases.includes(header)) {
        mapping[i] = field.key;
        usedFields.add(field.key);
        break;
      }
    }
  }

  // Second pass: partial matches for unmapped columns
  for (let i = 0; i < headers.length; i++) {
    if (mapping[i]) continue;
    const header = normalized[i];
    for (const field of schema.fields) {
      if (usedFields.has(field.key)) continue;
      if (field.aliases.some((a) => header.includes(a) || a.includes(header))) {
        mapping[i] = field.key;
        usedFields.add(field.key);
        break;
      }
    }
  }

  return mapping;
}

// ─── Validation ─────────────────────────────────────────────────────────────

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function validateRow(row, mapping, dataType, rowIndex, seenSKUs) {
  const schema = FIELD_SCHEMAS[dataType];
  if (!schema) return [];

  const errors = [];
  const getValue = (fieldKey) => {
    const colIdx = Object.entries(mapping).find(([, v]) => v === fieldKey);
    if (!colIdx) return '';
    return String(row[parseInt(colIdx[0])] ?? '').trim().normalize('NFC');
  };

  // Check required fields
  for (const field of schema.fields) {
    if (field.required) {
      const val = getValue(field.key);
      if (!val) {
        errors.push({
          row: rowIndex + 1,
          field: field.label,
          type: 'missing',
          message: `Missing ${field.label}`,
        });
      }
    }
  }

  // Type-specific validations
  for (const [colIdxStr, fieldKey] of Object.entries(mapping)) {
    const colIdx = parseInt(colIdxStr);
    const val = String(row[colIdx] ?? '').trim().normalize('NFC');
    if (!val) continue;

    const field = schema.fields.find((f) => f.key === fieldKey);
    if (!field) continue;

    if (field.type === 'number') {
      const num = parseFloat(val);
      if (isNaN(num)) {
        errors.push({ row: rowIndex + 1, field: field.label, type: 'invalid', message: `Invalid number in ${field.label}` });
      } else if (num < 0 && ['selling_price', 'cost_price', 'stock_quantity', 'amount', 'total'].includes(fieldKey)) {
        errors.push({ row: rowIndex + 1, field: field.label, type: 'negative', message: `Negative value in ${field.label}` });
      }
    }

    if (field.type === 'phone' && val) {
      const cleaned = val.replace(/\D/g, '').slice(-10);
      if (!PHONE_REGEX.test(cleaned)) {
        errors.push({ row: rowIndex + 1, field: field.label, type: 'invalid', message: `Invalid mobile number` });
      }
    }

    if (field.type === 'email' && val && !EMAIL_REGEX.test(val)) {
      errors.push({ row: rowIndex + 1, field: field.label, type: 'invalid', message: `Invalid email address` });
    }

    if (field.type === 'gstin' && val && !GSTIN_REGEX.test(val.toUpperCase())) {
      errors.push({ row: rowIndex + 1, field: field.label, type: 'invalid', message: `Invalid GSTIN format` });
    }
  }

  // SKU duplicate check
  if (dataType === 'products') {
    const sku = getValue('sku');
    if (sku) {
      if (seenSKUs.has(sku.toLowerCase())) {
        errors.push({ row: rowIndex + 1, field: 'SKU', type: 'duplicate', message: `Duplicate SKU: ${sku}` });
      }
      seenSKUs.add(sku.toLowerCase());
    }
  }

  return errors;
}

function validateAllRows(rows, mapping, dataType) {
  const seenSKUs = new Set();
  const allErrors = [];
  const errorRowIndices = new Set();

  for (let i = 0; i < rows.length; i++) {
    const errs = validateRow(rows[i], mapping, dataType, i, seenSKUs);
    if (errs.length > 0) {
      errorRowIndices.add(i);
      allErrors.push(...errs);
    }
  }

  return {
    errors: allErrors,
    errorRowIndices,
    totalErrors: allErrors.length,
    errorRows: errorRowIndices.size,
    validRows: rows.length - errorRowIndices.size,
    totalRows: rows.length,
    hasErrors: allErrors.length > 0,
  };
}

// ─── Data Transformation ────────────────────────────────────────────────────

function transformRows(rows, mapping, dataType) {
  const schema = FIELD_SCHEMAS[dataType];
  if (!schema) return [];

  return rows.map((row) => {
    const record = {};
    for (const [colIdxStr, fieldKey] of Object.entries(mapping)) {
      const colIdx = parseInt(colIdxStr);
      let val = row[colIdx] ?? '';
      const field = schema.fields.find((f) => f.key === fieldKey);
      if (field?.type === 'number') {
        val = parseFloat(val) || 0;
      } else {
        val = String(val).trim();
      }
      record[fieldKey] = val;
    }
    return record;
  });
}

// ─── localStorage Persistence ───────────────────────────────────────────────

function saveImportedData(records, dataType) {
  try {
    const key = STORAGE_PREFIX + dataType;
    const existing = getImportedData(dataType);
    const merged = [...existing, ...records];
    localStorage.setItem(key, JSON.stringify(merged));
    return { success: true, count: records.length };
  } catch (err) {
    return { success: false, error: 'Storage full or unavailable.' };
  }
}

function getImportedData(dataType) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + dataType);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function clearImportedData(dataType) {
  localStorage.removeItem(STORAGE_PREFIX + dataType);
}

// ─── Public API ─────────────────────────────────────────────────────────────

export const importService = {
  parseFile: async (file, method) => {
    if (method === 'excel') return parseExcelFile(file);
    if (method === 'csv') return parseCSVFile(file);
    throw new Error('Unsupported file type');
  },
  detectDataType,
  autoMapColumns,
  validateAllRows,
  transformRows,
  saveImportedData,
  getImportedData,
  clearImportedData,
  getFieldSchema: (dataType) => FIELD_SCHEMAS[dataType] || null,
  getAllDataTypes: () =>
    Object.entries(FIELD_SCHEMAS).map(([id, s]) => ({ id, label: s.label, icon: s.icon })),
};
