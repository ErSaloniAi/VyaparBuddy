import React, { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';
import './ImportPage.css';

export default function ImportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [currentStepIdx, setCurrentStepIdx] = useState(0); // 0: Products, 1: Sales, 2: Expenses
  const [importMethod, setImportMethod] = useState(null); // 'upload', 'manual'
  const [fileType, setFileType] = useState('csv'); // 'csv' or 'excel'

  // Upload parser states
  const [file, setFile] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [parsedRows, setParsedRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [diagnostics, setDiagnostics] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Manual Form state
  const [manualForm, setManualForm] = useState({});
  const [formErrors, setFormErrors] = useState({});

  const fileInputRef = useRef(null);

  const STEPS = [
    {
      id: 'products',
      title: t('importhub.items.products', 'Import Products & Inventory'),
      desc: t('importhub.items.products_desc', 'Understand what items you sell. This configures your stock levels and price book catalog.'),
      time: '1 min',
      icon: '📦',
      fields: [
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'Product Name'), required: true, type: 'text' },
        { key: 'category', label: t('settings.profile.category', 'Category'), required: false, type: 'text', defaultValue: 'General' },
        { key: 'selling_price', label: t('common.selling_price', 'Selling Price (₹)'), required: true, type: 'number' },
        { key: 'cost_price', label: t('common.cost_price', 'Purchase Cost (₹)'), required: true, type: 'number' },
        { key: 'unit', label: t('common.unit', 'Unit'), required: false, type: 'text', defaultValue: 'pcs' },
        { key: 'stock_quantity', label: t('common.stock', 'Current Stock'), required: false, type: 'number', defaultValue: 0 },
      ]
    },
    {
      id: 'sales',
      title: t('importhub.items.sales', "Import Today's Sales Logs"),
      desc: t('importhub.items.sales_desc', 'Generate your cockpit performance stats and daily profit margins instantly.'),
      time: '1 min',
      icon: '🧾',
      fields: [
        { key: 'date', label: t('common.date', 'Invoice Date'), required: true, type: 'date', defaultValue: new Date().toISOString().substring(0,10) },
        { key: 'product_name', label: t('onboarding.business_info.name_label', 'Product Name'), required: true, type: 'text' },
        { key: 'qty', label: t('common.qty', 'Quantity Sold'), required: true, type: 'number', defaultValue: 1 },
        { key: 'selling_price', label: t('common.selling_price', 'Selling Rate (₹)'), required: true, type: 'number' },
        { key: 'payment_mode', label: t('settings.financials.default_mode', 'Payment Method'), required: true, type: 'select', options: ['cash', 'upi', 'bank'] },
      ]
    },
    {
      id: 'expenses',
      title: t('importhub.items.expenses', "Import Today's Expenses"),
      desc: t('importhub.items.expenses_desc', "Calculate today's actual shop rent, salary, utilities, and logistics costs."),
      time: '30 sec',
      icon: '💸',
      fields: [
        { key: 'date', label: t('common.date', 'Date'), required: true, type: 'date', defaultValue: new Date().toISOString().substring(0,10) },
        { key: 'category', label: t('settings.profile.category', 'Expense Category'), required: true, type: 'select', options: ['Rent', 'Salary', 'Electricity', 'Internet', 'Transport', 'Marketing', 'Packaging', 'Other'] },
        { key: 'amount', label: t('common.amount', 'Amount (₹)'), required: true, type: 'number' },
      ]
    }
  ];

  const activeStep = STEPS[currentStepIdx];

  // Set manual form defaults when step changes
  React.useEffect(() => {
    const defaults = {};
    activeStep.fields.forEach(f => {
      defaults[f.key] = f.defaultValue !== undefined ? f.defaultValue : '';
    });
    setManualForm(defaults);
    setFormErrors({});
    setFile(null);
    setParsedRows([]);
    setImportMethod(null);
  }, [currentStepIdx]);

  // ─── Direct spreadsheet parser ───
  const triggerBrowse = (type) => {
    setFileType(type);
    fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    setFile(selected);
    setImportMethod('upload');

    const ext = selected.name.split('.').pop().toLowerCase();
    if (ext === 'csv') {
      Papa.parse(selected, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.data.length > 0) {
            const cols = Object.keys(results.data[0]);
            setHeaders(cols);
            setParsedRows(results.data);
            autoMapHeaders(cols);
          }
        }
      });
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        if (jsonData.length > 0) {
          const cols = Object.keys(jsonData[0]);
          setHeaders(cols);
          setParsedRows(jsonData);
          autoMapHeaders(cols);
        }
      };
      reader.readAsArrayBuffer(selected);
    }
  };

  const autoMapHeaders = (fileCols) => {
    const newMapping = {};
    activeStep.fields.forEach(field => {
      const match = fileCols.find(c => {
        const cClean = c.toLowerCase().replace(/[\s_-]/g, '');
        const keyClean = field.key.toLowerCase().replace(/[\s_-]/g, '');
        const lblClean = field.label.toLowerCase().replace(/[\s_-]/g, '');
        return cClean === keyClean || cClean === lblClean || cClean.includes(keyClean);
      });
      newMapping[field.key] = match || '';
    });
    setMapping(newMapping);
  };

  // Run validation checks before save
  const handleValidateAndCommit = () => {
    setSubmitting(true);
    const saved = [];
    
    parsedRows.forEach(row => {
      const item = {};
      let isRowValid = true;

      activeStep.fields.forEach(field => {
        const col = mapping[field.key];
        const val = col ? String(row[col] || '').trim() : '';

        if (field.required && !val) {
          isRowValid = false;
        }
        item[field.key] = val;
      });

      if (isRowValid) {
        saved.push(item);
      }
    });

    commitRecords(saved);
  };

  // ─── Manual Form Actions ───
  const handleManualField = (key, val) => {
    setManualForm({ ...manualForm, [key]: val });
    if (formErrors[key]) setFormErrors({ ...formErrors, [key] : '' });
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    activeStep.fields.forEach(f => {
      if (f.required && !manualForm[f.key]) {
        errors[f.key] = `${f.label} is required`;
      }
    });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    commitRecords([manualForm]);
  };

  // Save records and advance/complete
  const commitRecords = (recordsList) => {
    const localProducts = manualDataService.getRecords('products');

    recordsList.forEach(rec => {
      rec.id = 'ob_' + Math.floor(100000 + Math.random() * 900000);

      if (activeStep.id === 'products') {
        rec.sku = rec.sku || 'SKU-' + Math.floor(10000 + Math.random() * 90000);
        manualDataService.saveRecord('products', rec);
      } else if (activeStep.id === 'sales') {
        const amt = (parseFloat(rec.selling_price) || 0) * (parseFloat(rec.qty) || 1);
        dashboardService.saveEntry('sale', amt, `Sale: ${rec.qty}x ${rec.product_name} (${rec.payment_mode})`);
        
        // Destock if matches in catalog
        const match = localProducts.find(p => p.product_name.toLowerCase() === rec.product_name.toLowerCase());
        if (match) {
          match.stock_quantity = Math.max(0, (parseFloat(match.stock_quantity) || 0) - (parseFloat(rec.qty) || 1));
        }
      } else if (activeStep.id === 'expenses') {
        dashboardService.saveEntry('expense', parseFloat(rec.amount) || 0, `Expense: ${rec.category}`);
      }
    });

    if (activeStep.id === 'products') {
      localStorage.setItem('vyaparbuddy_products', JSON.stringify(localProducts));
    }

    // Save this history log entry
    const historyLog = JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]');
    historyLog.push({
      id: 'ob_imp_' + Date.now(),
      module: activeStep.id,
      date: new Date().toISOString(),
      count: recordsList.length,
      records: recordsList,
    });
    localStorage.setItem('vyaparbuddy_import_history', JSON.stringify(historyLog));

    setSubmitting(false);
    advanceStep();
  };

  const advanceStep = () => {
    if (currentStepIdx < 2) {
      setCurrentStepIdx(c => c + 1);
    } else {
      // Completed or skipped onboarding import
      const importedProducts = manualDataService.getRecords('products');
      if (importedProducts.length === 0) {
        localStorage.setItem('vyaparbuddy_import_skipped', 'true');
        localStorage.setItem('vyaparbuddy_setup_skipped', 'true');
      } else {
        localStorage.setItem('vyaparbuddy_import_skipped', 'false');
      }
      navigate('/dashboard', { replace: true });
    }
  };

  const progressPct = Math.round(((currentStepIdx) / 3) * 100);

  return (
    <div className="ob-import-wizard-page">
      
      {/* Distraction-free Background effects */}
      <div className="ob-page__bg">
        <div className="ob-page__orb ob-page__orb--1" />
        <div className="ob-page__orb ob-page__orb--2" />
        <div className="ob-page__orb ob-page__orb--3" />
        <div className="ob-page__noise" />
      </div>

      <div className="ob-wizard-container">
        
        {/* Progress header bar */}
        <div className="ob-wizard-header">
          <span className="ob-wizard-subtitle">{t('common.manage', 'Business Setup')}</span>
          <span className="ob-wizard-steps-lbl">{t('common.step', 'Step')} {currentStepIdx + 1} {t('settings.profile.state', 'of')} 3</span>
          <div className="ob-wizard-progress-bar-wrap">
            <div className="ob-wizard-progress-bar-fill" style={{ width: `${progressPct || 10}%` }} />
          </div>
          <span className="ob-wizard-pct-lbl">{progressPct}% {t('common.complete', 'Complete')}</span>
        </div>

        {/* Dynamic Step Panel card */}
        <div className="ob-wizard-card animate-slide-in-right" key={currentStepIdx}>
          <div className="ob-wizard-card-header">
            <span className="ob-wizard-card-icon">{activeStep.icon}</span>
            <div>
              <h2>{activeStep.title}</h2>
              <p className="text-slate-400 text-sm mt-1">{activeStep.desc}</p>
            </div>
            <span className="ob-wizard-card-time">⏱️ {activeStep.time}</span>
          </div>

          {/* Option Grid (Show if no method selected) */}
          {!importMethod ? (
            <div className="ob-wizard-methods">
              <div className="ob-method-card" onClick={() => triggerBrowse('csv')}>
                <span className="ob-method-card-icon">📄</span>
                <h3>{t('importhub.upload_csv', 'Upload CSV File')}</h3>
                <p>{t('importhub.upload_csv_desc', 'Import columns from standard comma-separated text sheets.')}</p>
              </div>

              <div className="ob-method-card" onClick={() => triggerBrowse('excel')}>
                <span className="ob-method-card-icon">📊</span>
                <h3>{t('importhub.upload_excel', 'Upload Excel Sheet')}</h3>
                <p>{t('importhub.upload_excel_desc', 'Import columns from .xlsx or .xls spreadsheets.')}</p>
              </div>

              <div className="ob-method-card" onClick={() => setImportMethod('manual')}>
                <span className="ob-method-card-icon">✍️</span>
                <h3>{t('importhub.enter_manual', 'Enter Details Manually')}</h3>
                <p>{t('importhub.enter_manual_desc', 'Type the fields directly in a simple, fast manual setup form.')}</p>
              </div>
            </div>
          ) : (
            <div className="ob-wizard-workspace animate-fade-in">
              
              {/* Upload column mapping overlay */}
              {importMethod === 'upload' && (
                <div className="ob-upload-workspace">
                  <h4>{t('importhub.confirm_headers', 'Confirm spreadsheet header columns')}</h4>
                  <p className="text-xs text-slate-400 mb-4">{t('importhub.confirm_headers_desc', 'We matched fields automatically. Re-map columns if needed.')}</p>

                  <div className="ob-mapping-grid mb-6">
                    {activeStep.fields.map(f => (
                      <div key={f.key} className="ob-mapping-row flex justify-between items-center py-2 border-b border-slate-800">
                        <span className="text-sm font-semibold">{f.label} {f.required && <span className="text-red-400">*</span>}</span>
                        <select
                          value={mapping[f.key] || ''}
                          onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value })}
                          className="ob-field__input w-48"
                        >
                          <option value="">-- Ignore --</option>
                          {headers.map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3">
                    <button className="ob-btn ob-btn--ghost" onClick={() => setImportMethod(null)}>{t('common.cancel')}</button>
                    <button className="ob-btn ob-btn--primary" onClick={handleValidateAndCommit} disabled={submitting}>
                      {submitting ? t('common.saving') : t('common.verify_save', 'Validate & Import')}
                    </button>
                  </div>
                </div>
              )}

              {/* Manual Form entry */}
              {importMethod === 'manual' && (
                <form className="ob-manual-workspace" onSubmit={handleManualSubmit}>
                  <div className="ob-manual-form-grid mb-6">
                    {activeStep.fields.map(f => (
                      <div key={f.key} className="ob-field">
                        <label className="ob-field__label">{f.label} {f.required && <span className="text-red-400">*</span>}</label>
                        {f.type === 'select' ? (
                          <select
                            value={manualForm[f.key] || ''}
                            onChange={(e) => handleManualField(f.key, e.target.value)}
                            className={`ob-field__input ${formErrors[f.key] ? 'ob-field__input--error' : ''}`}
                          >
                            <option value="">-- Select --</option>
                            {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                          </select>
                        ) : (
                          <input
                            type={f.type}
                            value={manualForm[f.key] || ''}
                            onChange={(e) => handleManualField(f.key, e.target.value)}
                            className={`ob-field__input ${formErrors[f.key] ? 'ob-field__input--error' : ''}`}
                          />
                        )}
                        {formErrors[f.key] && <p className="ob-field__error">{formErrors[f.key]}</p>}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3">
                    <button type="button" className="ob-btn ob-btn--ghost" onClick={() => setImportMethod(null)}>{t('common.cancel')}</button>
                    <button type="submit" className="ob-btn ob-btn--primary">{t('common.save', 'Save Entry & Proceed')}</button>
                  </div>
                </form>
              )}

            </div>
          )}

          {/* Hidden File Input tag */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            style={{ display: 'none' }}
          />

          {/* Step Footer Actions */}
          <div className="ob-wizard-footer mt-6 flex justify-between items-center border-t border-slate-800/60 pt-4">
            <button className="ob-btn ob-btn--ghost" onClick={advanceStep}>
              {t('onboarding.welcome.skip_btn', 'Skip this step for now')}
            </button>
            {currentStepIdx > 0 && !importMethod && (
              <button className="ob-btn ob-btn--ghost" onClick={() => setCurrentStepIdx(c => c - 1)}>
                ← {t('common.back')}
              </button>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
