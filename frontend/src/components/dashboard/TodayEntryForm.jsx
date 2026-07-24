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

      // 3. Process inventory stock entries
      const validInv = inventoryItems.filter(item => item.name && item.qty);
      if (validInv.length > 0) {
        await dashboardService.saveEntry('purchase', 0, `Stock adjusted for ${validInv.length} products`);
      }

      // 4. Dismiss setup banner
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
            <h1>📝 TODAY'S BUSINESS ENTRY</h1>
            <p>Add your daily sales, expenses, and invoices manually with real-time calculations.</p>
          </div>

          {/* Real-time Calculation Summary Bar with High Contrast Labels */}
          <div className="te-summary-strip">
            <div className="te-summary-card">
              <span className="te-summary-label">REVENUE (TODAY)</span>
              <div className="te-summary-value te-summary-value--revenue">
                ₹{calculatedSales.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="te-summary-card">
              <span className="te-summary-label">EXPENSES (TODAY)</span>
              <div className="te-summary-value te-summary-value--expense">
                ₹{calculatedExpenses.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="te-summary-card">
              <span className="te-summary-label">NET PROFIT</span>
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
              <h2>📊 Sales Ledger</h2>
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
              <h2>💸 Expenses (Today)</h2>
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
            <h2>📦 Inventory Adjustments</h2>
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

            <button type="button" className="te-add-row-btn" onClick={addInventoryRow}>
              + Add Item Row
            </button>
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
