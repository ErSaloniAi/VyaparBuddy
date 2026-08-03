import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { dashboardService } from '../../services/dashboardService';
import { manualDataService } from '../../services/manualDataService';
import './TodayEntryForm.css';

export default function TodayEntryForm({ onCancel, onSuccess }) {
  const { t, i18n } = useTranslation();

  // Sales state
  const [totalSales, setTotalSales] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [onlineTransfers, setOnlineTransfers] = useState('');
  const [returnsDiscounts, setReturnsDiscounts] = useState('');

  // Expenses state
  const [staffSalary, setStaffSalary] = useState('');
  const [utilities, setUtilities] = useState('');
  const [rentLease, setRentLease] = useState('');
  const [otherExpenses, setOtherExpenses] = useState('');
  const [expenseNote, setExpenseNote] = useState('');

  // Inventory changes
  const [inventoryItems, setInventoryItems] = useState([
    { id: '1', name: '', qty: '', unit: 'pcs', notes: '' }
  ]);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Existing products list for autosuggest
  const existingProducts = useMemo(() => {
    return manualDataService.getRecords('products');
  }, []);

  // Load draft from localStorage on mount
  useEffect(() => {
    const draft = JSON.parse(localStorage.getItem('vyaparbuddy_entry_draft') || '{}');
    if (draft.sales) {
      setTotalSales(draft.sales.totalSales || '');
      setCashReceived(draft.sales.cashReceived || '');
      setOnlineTransfers(draft.sales.onlineTransfers || '');
      setReturnsDiscounts(draft.sales.returnsDiscounts || '');
    }
    if (draft.expenses) {
      setStaffSalary(draft.expenses.staffSalary || '');
      setUtilities(draft.expenses.utilities || '');
      setRentLease(draft.expenses.rentLease || '');
      setOtherExpenses(draft.expenses.otherExpenses || '');
      setExpenseNote(draft.expenses.expenseNote || '');
    }
    if (draft.inventory && draft.inventory.length > 0) {
      setInventoryItems(draft.inventory);
    }
  }, []);

  // Autosave draft to localStorage
  useEffect(() => {
    const draftPayload = {
      sales: { totalSales, cashReceived, onlineTransfers, returnsDiscounts },
      expenses: { staffSalary, utilities, rentLease, otherExpenses, expenseNote },
      inventory: inventoryItems
    };
    localStorage.setItem('vyaparbuddy_entry_draft', JSON.stringify(draftPayload));
  }, [totalSales, cashReceived, onlineTransfers, returnsDiscounts, staffSalary, utilities, rentLease, otherExpenses, expenseNote, inventoryItems]);

  // Calculations
  const calculatedSales = parseFloat(totalSales) || 0;
  const calculatedExpenses = (parseFloat(staffSalary) || 0) + (parseFloat(utilities) || 0) + (parseFloat(rentLease) || 0) + (parseFloat(otherExpenses) || 0);
  const calculatedNet = calculatedSales - calculatedExpenses;

  // Inventory table actions
  const handleInventoryChange = (index, field, value) => {
    const updated = [...inventoryItems];
    updated[index][field] = value;
    setInventoryItems(updated);
  };

  const addInventoryRow = () => {
    setInventoryItems([
      ...inventoryItems,
      { id: Date.now().toString(), name: '', qty: '', unit: 'pcs', notes: '' }
    ]);
  };

  const removeInventoryRow = (index) => {
    if (inventoryItems.length === 1) {
      setInventoryItems([{ id: '1', name: '', qty: '', unit: 'pcs', notes: '' }]);
    } else {
      setInventoryItems(inventoryItems.filter((_, i) => i !== index));
    }
  };

  // Quick preset helper for total sales
  const addQuickSales = (amount) => {
    const current = parseFloat(totalSales) || 0;
    setTotalSales((current + amount).toString());
  };

  // Quick preset helper for other expenses
  const addQuickExpenses = (amount) => {
    const current = parseFloat(otherExpenses) || 0;
    setOtherExpenses((current + amount).toString());
  };

  // Submit data entry to backend / local service
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const salesAmt = parseFloat(totalSales) || 0;
      const salaryAmt = parseFloat(staffSalary) || 0;
      const utilsAmt = parseFloat(utilities) || 0;
      const rentAmt = parseFloat(rentLease) || 0;
      const otherAmt = parseFloat(otherExpenses) || 0;

      // 1. Save Sales Entry (if any)
      if (salesAmt > 0) {
        await dashboardService.saveEntry('sale', salesAmt, t('today.quick_entry.add_sale', 'Today\'s Total Sales'));
      }

      // 2. Save Expense Entry (if any)
      const totalExpense = salaryAmt + utilsAmt + rentAmt + otherAmt;
      if (totalExpense > 0) {
        const desc = expenseNote || t('today.quick_entry.add_expense', 'Today\'s Business Expenses');
        await dashboardService.saveEntry('expense', totalExpense, desc);
      }

      // 3. Process inventory stock entries & sync to backend adjust-stock endpoint
      const validInv = inventoryItems.filter(item => item.name && item.qty);
      if (validInv.length > 0) {
        await dashboardService.saveEntry('purchase', 0, `Stock adjusted for ${validInv.length} products`);

        // Async sync to Django backend adjust-stock API
        for (const item of validInv) {
          try {
            const matchedProd = existingProducts.find(p => p.product_name.toLowerCase() === item.name.toLowerCase());
            const targetUuid = matchedProd ? (matchedProd.uuid || matchedProd.id) : null;

            if (targetUuid) {
              await api.post(`/products/${targetUuid}/adjust-stock/`, {
                qty_changed: parseFloat(item.qty),
                movement_type: 'Manual',
                reason: item.notes || 'Daily Today Entry'
              });
            } else {
              // Create product first then adjust
              const { data: newProd } = await api.post('/products/', {
                product_name: item.name,
                sku: 'SKU-' + Math.floor(10000 + Math.random() * 90000),
                unit: item.unit || 'pcs',
                cost_price: 0,
                selling_price: 0,
                min_stock: 5,
                stock_quantity: parseFloat(item.qty) || 0
              });
              if (newProd?.uuid || newProd?.id) {
                await api.post(`/products/${newProd.uuid || newProd.id}/adjust-stock/`, {
                  qty_changed: parseFloat(item.qty),
                  movement_type: 'Manual',
                  reason: item.notes || 'Daily Today Entry'
                });
              }
            }
          } catch (stkErr) {
            console.error(`Failed to adjust stock for ${item.name}:`, stkErr);
          }
        }
      }

      // 4. Trigger sync from backend to refresh all state from PostgreSQL
      try {
        await syncService.syncFromBackend();
      } catch (sErr) {
        console.error("Post-submission sync error:", sErr);
      }

      // 5. Dismiss setup banner and clear draft only on successful backend persistence
      localStorage.setItem('vyaparbuddy_setup_banner_dismissed', 'true');
      localStorage.removeItem('vyaparbuddy_entry_draft');

      onSuccess(t('common.save', '✓ Today\'s business data submitted successfully.'));
    } catch (err) {
      console.error(err);
      setMessage('✕ Failed to submit data. Please check your network connection.');
    } finally {
      setSaving(false);
    }
  };

  // Mode & CSV State
  const [entryMode, setEntryMode] = useState('manual'); // 'manual' | 'csv'
  const [csvFileName, setCsvFileName] = useState('');
  const [csvStatusMsg, setCsvStatusMsg] = useState('');

  // Sample CSV generator & downloader
  const downloadSampleCsv = () => {
    const csvContent = `Type,Amount,Category,Notes
Sales,5000,Revenue,Total daily sales
Cash,3000,Revenue,Cash received
Online,2000,Revenue,UPI GPay transfers
Salary,500,Expense,Staff helper wages
Utilities,300,Expense,Electricity bill
Rent,1000,Expense,Shop rent share
OtherExpenses,200,Expense,Tea and office supplies
Item,Qty,Unit,Notes
Sugar,10,kg,Stock restock
LED Bulb,5,pcs,Store usage`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'VyaparBuddy_Daily_Entry_Sample.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV File Parser
  const handleCsvFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text !== 'string') return;

        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        let parsedSales = 0;
        let parsedCash = 0;
        let parsedOnline = 0;
        let parsedSalary = 0;
        let parsedUtils = 0;
        let parsedRent = 0;
        let parsedOther = 0;
        const newInvItems = [];

        lines.forEach((line) => {
          const parts = line.split(',').map(p => p.trim());
          if (parts.length < 2) return;

          const key = parts[0].toLowerCase();
          const val = parseFloat(parts[1]) || 0;
          const note = parts[3] || parts[2] || '';

          if (key.includes('sale') || key.includes('revenue')) {
            parsedSales += val;
          } else if (key.includes('cash')) {
            parsedCash += val;
          } else if (key.includes('online') || key.includes('upi')) {
            parsedOnline += val;
          } else if (key.includes('salary') || key.includes('wage')) {
            parsedSalary += val;
          } else if (key.includes('utilit') || key.includes('bill') || key.includes('electricity')) {
            parsedUtils += val;
          } else if (key.includes('rent')) {
            parsedRent += val;
          } else if (key.includes('other')) {
            parsedOther += val;
          } else if (key !== 'type' && key !== 'item' && parts.length >= 3) {
            // Treat as inventory row (Item, Qty, Unit, Notes)
            newInvItems.push({
              id: Date.now().toString() + Math.random(),
              name: parts[0],
              qty: parts[1],
              unit: parts[2] || 'pcs',
              notes: note
            });
          }
        });

        if (parsedSales > 0) setTotalSales(parsedSales.toString());
        if (parsedCash > 0) setCashReceived(parsedCash.toString());
        if (parsedOnline > 0) setOnlineTransfers(parsedOnline.toString());
        if (parsedSalary > 0) setStaffSalary(parsedSalary.toString());
        if (parsedUtils > 0) setUtilities(parsedUtils.toString());
        if (parsedRent > 0) setRentLease(parsedRent.toString());
        if (parsedOther > 0) setOtherExpenses(parsedOther.toString());
        if (newInvItems.length > 0) setInventoryItems(newInvItems);

        setCsvStatusMsg(`✓ Successfully imported data from ${file.name}! Review and edit values below before saving.`);
      } catch (err) {
        console.error(err);
        setCsvStatusMsg('✕ Error parsing CSV file. Please use the sample format.');
      }
    };

    reader.readAsText(file);
  };

  // Section-specific CSV Handlers
  const handleSalesCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text !== 'string') return;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        let s = 0, c = 0, o = 0, r = 0;
        lines.forEach(line => {
          const parts = line.split(',').map(p => p.trim());
          if (parts.length < 2) return;
          const k = parts[0].toLowerCase();
          const v = parseFloat(parts[1]) || 0;
          if (k.includes('sale') || k.includes('revenue')) s += v;
          else if (k.includes('cash')) c += v;
          else if (k.includes('online') || k.includes('upi')) o += v;
          else if (k.includes('return') || k.includes('discount')) r += v;
        });
        if (s > 0) setTotalSales(s.toString());
        if (c > 0) setCashReceived(c.toString());
        if (o > 0) setOnlineTransfers(o.toString());
        if (r > 0) setReturnsDiscounts(r.toString());
        setCsvStatusMsg(`✓ Imported Sales CSV (${file.name})`);
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  const handleExpenseCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text !== 'string') return;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        let sal = 0, ut = 0, rt = 0, oth = 0;
        let noteStr = '';
        lines.forEach(line => {
          const parts = line.split(',').map(p => p.trim());
          if (parts.length < 2) return;
          const k = parts[0].toLowerCase();
          const v = parseFloat(parts[1]) || 0;
          if (k.includes('salary') || k.includes('wage')) sal += v;
          else if (k.includes('utilit') || k.includes('bill') || k.includes('electric')) ut += v;
          else if (k.includes('rent')) rt += v;
          else if (k.includes('other') || k.includes('expense')) oth += v;
          if (parts[2]) noteStr += (noteStr ? ', ' : '') + parts[2];
        });
        if (sal > 0) setStaffSalary(sal.toString());
        if (ut > 0) setUtilities(ut.toString());
        if (rt > 0) setRentLease(rt.toString());
        if (oth > 0) setOtherExpenses(oth.toString());
        if (noteStr) setExpenseNote(noteStr);
        setCsvStatusMsg(`✓ Imported Expenses CSV (${file.name})`);
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  const handleInventoryCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text !== 'string') return;
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const newRows = [];
        lines.forEach(line => {
          const parts = line.split(',').map(p => p.trim());
          if (parts.length < 2) return;
          if (parts[0].toLowerCase() === 'item' || parts[0].toLowerCase() === 'name') return;
          newRows.push({
            id: Date.now().toString() + Math.random(),
            name: parts[0],
            qty: parts[1],
            unit: parts[2] || 'pcs',
            notes: parts[3] || ''
          });
        });
        if (newRows.length > 0) {
          setInventoryItems(prev => [...prev.filter(i => i.name.trim() !== ''), ...newRows]);
          setCsvStatusMsg(`✓ Added ${newRows.length} stock item rows from ${file.name}`);
        }
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="te-form-page animate-fade-in">
      <div className="te-form-page__bg">
        <div className="te-orb te-orb--1" />
        <div className="te-orb te-orb--2" />
        <div className="te-noise" />
      </div>

      <div className="te-container">
        {/* Header */}
        <header className="te-header">
          <div className="te-header-brand">
            <span>VB</span> {t('dashboard.nav.enter_today_data', "Enter Today's Data")}
          </div>
          <button className="te-close-btn" onClick={onCancel} title="Exit Form">✕</button>
        </header>

        <form className="te-form" onSubmit={handleSubmit}>
          <div className="te-title-row">
            <h1>📝 {t('today.quick_entry.title', "TODAY'S BUSINESS ENTRY")}</h1>
            <p>{t('today.quick_entry.subtitle', 'Add your daily sales, expenses, and stock adjustments with real-time calculations.')}</p>
          </div>

          {csvStatusMsg && (
            <div className="te-alert" style={{ background: 'rgba(6, 214, 160, 0.12)', border: '1px solid #06D6A0', color: '#06D6A0', marginBottom: '16px' }}>
              {csvStatusMsg}
            </div>
          )}

          {/* Real-time Calculation Summary Bar with High Contrast Labels */}
          <div className="te-summary-strip">
            <div className="te-summary-card">
              <span className="te-summary-label">{t('today.quick_entry.revenue_label', 'REVENUE (TODAY)')}</span>
              <div className="te-summary-value te-summary-value--revenue">
                ₹{calculatedSales.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="te-summary-card">
              <span className="te-summary-label">{t('today.quick_entry.expense_label', 'EXPENSES (TODAY)')}</span>
              <div className="te-summary-value te-summary-value--expense">
                ₹{calculatedExpenses.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="te-summary-card">
              <span className="te-summary-label">{t('today.quick_entry.profit_label', 'NET PROFIT')}</span>
              <div className={`te-summary-value ${calculatedNet >= 0 ? 'te-summary-value--profit' : 'te-summary-value--expense'}`}>
                ₹{calculatedNet.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {message && (
            <div className="te-alert te-alert--error">
              {message}
            </div>
          )}

          <div className="te-grid">
            {/* Sales Ledger Card */}
            <div className="te-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <h2 style={{ margin: 0 }}>📊 Sales Ledger</h2>
                <label 
                  htmlFor="sales-csv-input"
                  className="te-chip te-chip--sales"
                  style={{ cursor: 'pointer', margin: 0, padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  📥 Upload Sales CSV
                </label>
                <input id="sales-csv-input" type="file" accept=".csv" onChange={handleSalesCsvFile} style={{ display: 'none' }} />
              </div>
              <p className="te-card-desc">Enter today's revenues, cash received, and digital payments.</p>

              <div className="te-field">
                <label>Revenue (Today) (₹)</label>
                <input
                  type="number"
                  value={totalSales}
                  onChange={(e) => setTotalSales(e.target.value)}
                  placeholder="₹ 0.00"
                  min="0"
                />
              </div>

              {/* Sales Quick Chips */}
              <div className="te-quick-chips">
                {[100, 500, 1000, 2000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="te-chip te-chip--sales"
                    onClick={() => addQuickSales(amt)}
                  >
                    +₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="te-row">
                <div className="te-field">
                  <label>Cash Received (₹)</label>
                  <input
                    type="number"
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder="₹ Cash"
                    min="0"
                  />
                </div>

                <div className="te-field">
                  <label>UPI / Digital Payment (₹)</label>
                  <input
                    type="number"
                    value={onlineTransfers}
                    onChange={(e) => setOnlineTransfers(e.target.value)}
                    placeholder="₹ UPI / Card"
                    min="0"
                  />
                </div>
              </div>

              <div className="te-field">
                <label>Returns &amp; Discounts (₹)</label>
                <input
                  type="number"
                  value={returnsDiscounts}
                  onChange={(e) => setReturnsDiscounts(e.target.value)}
                  placeholder="₹ 0.00"
                  min="0"
                />
              </div>
            </div>

            {/* Expenses Card */}
            <div className="te-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <h2 style={{ margin: 0 }}>💸 Expenses (Today)</h2>
                <label 
                  htmlFor="expense-csv-input"
                  className="te-chip te-chip--expense"
                  style={{ cursor: 'pointer', margin: 0, padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  📥 Upload Expense CSV
                </label>
                <input id="expense-csv-input" type="file" accept=".csv" onChange={handleExpenseCsvFile} style={{ display: 'none' }} />
              </div>
              <p className="te-card-desc">Log cash outflows, shop bills, or staff wages for the day.</p>

              <div className="te-row">
                <div className="te-field">
                  <label>Staff Wages &amp; Salary (₹)</label>
                  <input
                    type="number"
                    value={staffSalary}
                    onChange={(e) => setStaffSalary(e.target.value)}
                    placeholder="₹ Salary"
                    min="0"
                  />
                </div>

                <div className="te-field">
                  <label>Utilities &amp; Bills (₹)</label>
                  <input
                    type="number"
                    value={utilities}
                    onChange={(e) => setUtilities(e.target.value)}
                    placeholder="₹ Bills"
                    min="0"
                  />
                </div>
              </div>

              <div className="te-row">
                <div className="te-field">
                  <label>Shop Rent &amp; Lease (₹)</label>
                  <input
                    type="number"
                    value={rentLease}
                    onChange={(e) => setRentLease(e.target.value)}
                    placeholder="₹ Rent"
                    min="0"
                  />
                </div>

                <div className="te-field">
                  <label>Other Expenses (₹)</label>
                  <input
                    type="number"
                    value={otherExpenses}
                    onChange={(e) => setOtherExpenses(e.target.value)}
                    placeholder="₹ Other"
                    min="0"
                  />
                </div>
              </div>

              {/* Expense Quick Chips */}
              <div className="te-quick-chips">
                {[100, 200, 500, 1000, 2000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="te-chip te-chip--expense"
                    onClick={() => addQuickExpenses(amt)}
                  >
                    +₹{amt.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>

              <div className="te-field">
                <label>Expense Category Note / Vendor</label>
                <input
                  type="text"
                  value={expenseNote}
                  onChange={(e) => setExpenseNote(e.target.value)}
                  placeholder="e.g. Purchased tea, office broadband, Sharma General Store"
                />
              </div>
            </div>
          </div>

          {/* Inventory Adjustments Section */}
          <div className="te-card te-card--full mt-6">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <h2 style={{ margin: 0 }}>📦 Inventory Adjustments</h2>
              <label 
                htmlFor="inventory-csv-input"
                className="te-chip te-chip--sales"
                style={{ cursor: 'pointer', margin: 0, padding: '4px 10px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                📥 Upload Stock CSV
              </label>
              <input id="inventory-csv-input" type="file" accept=".csv" onChange={handleInventoryCsvFile} style={{ display: 'none' }} />
            </div>
            <p className="te-card-desc">Log stock receipts (+) or items sold / consumed (-).</p>

            {/* Datalist for Product Autosuggest */}
            <datalist id="products-autosuggest">
              {existingProducts.map((p) => (
                <option key={p.id} value={p.product_name} />
              ))}
            </datalist>

            <div className="te-table-wrapper">
              <table className="te-table">
                <thead>
                  <tr>
                    <th>ITEM NAME</th>
                    <th>QTY CHANGE (+/-)</th>
                    <th>UNIT</th>
                    <th>REASON / NOTE</th>
                    <th style={{ width: '70px', textAlign: 'center' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryItems.map((item, idx) => (
                    <tr key={item.id}>
                      <td>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleInventoryChange(idx, 'name', e.target.value)}
                          placeholder="e.g. Sugar, Rice, Milk"
                          className="te-table-input"
                          list="products-autosuggest"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => handleInventoryChange(idx, 'qty', e.target.value)}
                          placeholder="e.g. +10, -5"
                          className="te-table-input"
                        />
                      </td>
                      <td>
                        <select
                          value={item.unit}
                          onChange={(e) => handleInventoryChange(idx, 'unit', e.target.value)}
                          className="te-table-select"
                        >
                          <option value="pcs">Pcs</option>
                          <option value="kg">Kg</option>
                          <option value="liters">Liters</option>
                          <option value="box">Boxes</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => handleInventoryChange(idx, 'notes', e.target.value)}
                          placeholder="Reason"
                          className="te-table-input"
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="te-row-del-btn"
                          onClick={() => removeInventoryRow(idx)}
                          title="Remove item"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button type="button" className="te-add-row-btn" onClick={addInventoryRow}>
                + Add Item Row
              </button>

              <label 
                htmlFor="inventory-csv-input-btn"
                className="te-add-row-btn"
                style={{ cursor: 'pointer', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                📂 Import Stock CSV
              </label>
              <input id="inventory-csv-input-btn" type="file" accept=".csv" onChange={handleInventoryCsvFile} style={{ display: 'none' }} />
            </div>
          </div>

          {/* Action Footer with Save Pill and Clean Button Hierarchy */}
          <footer className="te-footer-actions">
            <div className="te-save-status-pill">
              {saving ? (
                <span className="te-pill-saving">⏳ Saving logs...</span>
              ) : (
                <span className="te-pill-saved">💾 Draft Auto-Saved</span>
              )}
            </div>

            <div className="te-footer-buttons">
              <button type="button" className="te-btn te-btn--ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="submit" className="te-btn te-btn--primary" disabled={saving}>
                {saving ? 'Saving...' : '✓ Save'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
