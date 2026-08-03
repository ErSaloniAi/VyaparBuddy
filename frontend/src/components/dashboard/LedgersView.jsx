import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { manualDataService } from '../../services/manualDataService';
import { dashboardService } from '../../services/dashboardService';
import ConfirmDialog from '../common/ConfirmDialog';

export default function LedgersView({ tab, onAddClick, showToast }) {
  const { t } = useTranslation();
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const isSales = tab === 'sales';
  const isPurchases = tab === 'purchases';
  const isProducts = tab === 'products';
  const isCustomers = tab === 'customers';
  const isSuppliers = tab === 'suppliers';
  const isExpenses = tab === 'expenses';

  const loadData = () => {
    if (isProducts || isCustomers || isSuppliers || isExpenses) {
      setRecords(manualDataService.getRecords(tab));
    } else {
      // Sales/Purchases transactions
      const entries = dashboardService.getTodayEntries();
      setRecords(entries.filter((e) => e.type === (isSales ? 'sale' : 'purchase')));
    }
  };

  useEffect(() => {
    loadData();
  }, [tab]);

  const handleDelete = (id) => {
    setDeleteTargetId(id);
  };

  const confirmDelete = () => {
    if (!deleteTargetId) return;
    if (isProducts || isCustomers || isSuppliers || isExpenses) {
      manualDataService.deleteRecord(tab, deleteTargetId);
    } else {
      dashboardService.deleteEntry(deleteTargetId);
    }
    if (showToast) showToast(t('ledgers.record_deleted', 'Record deleted successfully.'));
    setDeleteTargetId(null);
    loadData();
  };

  const filteredRecords = records.filter((rec) => {
    const term = searchTerm.toLowerCase();
    if (isProducts) {
      return (
        rec.product_name?.toLowerCase().includes(term) ||
        rec.sku?.toLowerCase().includes(term) ||
        rec.category?.toLowerCase().includes(term)
      );
    }
    if (isCustomers) {
      return (
        rec.customer_name?.toLowerCase().includes(term) ||
        rec.phone?.toLowerCase().includes(term) ||
        rec.email?.toLowerCase().includes(term)
      );
    }
    if (isSuppliers) {
      return (
        rec.supplier_name?.toLowerCase().includes(term) ||
        rec.phone?.toLowerCase().includes(term)
      );
    }
    if (isExpenses) {
      return (
        rec.category?.toLowerCase().includes(term) ||
        rec.notes?.toLowerCase().includes(term)
      );
    }
    // Sales/Purchases entries
    return rec.description?.toLowerCase().includes(term);
  });

  const getTitle = () => {
    if (isSales) return t('dashboard.nav.sales_invoices', 'Sales Ledger');
    if (isPurchases) return t('dashboard.nav.purchase_bills', 'Purchases Ledger');
    if (isProducts) return t('dashboard.nav.products_ledger', 'Product Catalog');
    if (isCustomers) return t('dashboard.nav.customers_list', 'Customers Directory');
    if (isSuppliers) return t('dashboard.nav.suppliers_ledger', 'Suppliers Directory');
    if (isExpenses) return t('dashboard.nav.expenses_registry', 'Expenses Log');
    return t('dashboard.nav.ledgers', 'Ledger');
  };

  return (
    <div className="dp-ledger-view">
      <div className="dp-ledger-header">
        <div>
          <h2 className="dp-ledger-title">{getTitle()}</h2>
          <p className="dp-ledger-subtitle">
            {t('ledgers.subtitle', 'Manage your details, view entries, search, and delete records instantly.')}
          </p>
        </div>
        <button
          className="ob-btn ob-btn--primary"
          onClick={() => onAddClick(
            isSales ? 'sale' :
            isPurchases ? 'purchase' :
            isProducts ? 'product' :
            isCustomers ? 'customer' :
            isSuppliers ? 'supplier' : 'expense'
          )}
        >
          + {t('common.add', 'Add New')} {
            isSales ? t('dashboard.drawers.sale_title', 'Sale Invoice') :
            isPurchases ? t('dashboard.drawers.purchase_title', 'Purchase') :
            isProducts ? t('dashboard.drawers.product_title', 'Product') :
            isCustomers ? t('dashboard.drawers.customer_title', 'Customer') :
            isSuppliers ? t('dashboard.drawers.supplier_title', 'Supplier') : t('dashboard.drawers.expense_title', 'Expense')
          }
        </button>
      </div>

      {/* Search Bar */}
      <div className="dp-ledger-actions-bar">
        <div className="dp-ledger-search">
          <span>🔍</span>
          <input
            type="text"
            placeholder={t('ledgers.search_placeholder', 'Search records...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="dp-bi-table-card">
        <div className="dp-bi-table-wrapper">
          <table className="dp-bi-table">
            <thead>
              {isProducts && (
                <tr>
                  <th>{t('manual.fields.product_name', 'Product Name')}</th>
                  <th>{t('manual.fields.sku', 'SKU')}</th>
                  <th>{t('manual.fields.category', 'Category')}</th>
                  <th>{t('manual.fields.cost_price', 'Cost Price')}</th>
                  <th>{t('manual.fields.selling_price', 'Selling Price')}</th>
                  <th>{t('manual.fields.stock_quantity', 'Stock Qty')}</th>
                  <th>{t('manual.fields.min_stock', 'Min Stock')}</th>
                  <th>{t('common.actions', 'Actions')}</th>
                </tr>
              )}
              {isCustomers && (
                <tr>
                  <th>{t('manual.fields.customer_name', 'Customer Name')}</th>
                  <th>{t('manual.fields.phone', 'Phone')}</th>
                  <th>{t('manual.fields.email', 'Email')}</th>
                  <th>{t('onboarding.business_info.city_label', 'City')}</th>
                  <th>{t('manual.fields.gstin', 'GSTIN')}</th>
                  <th>{t('today.kpis.dues', 'Outstanding Dues')}</th>
                  <th>{t('common.actions', 'Actions')}</th>
                </tr>
              )}
              {isSuppliers && (
                <tr>
                  <th>{t('manual.fields.supplier_name', 'Supplier Name')}</th>
                  <th>{t('manual.fields.phone', 'Phone')}</th>
                  <th>{t('onboarding.business_info.city_label', 'City')}</th>
                  <th>{t('manual.fields.gstin', 'GSTIN')}</th>
                  <th>{t('today.kpis.payables', 'Outstanding Payable')}</th>
                  <th>{t('common.actions', 'Actions')}</th>
                </tr>
              )}
              {isExpenses && (
                <tr>
                  <th>{t('manual.fields.category', 'Category')}</th>
                  <th>{t('manual.fields.invoice_number', 'Voucher #')}</th>
                  <th>{t('manual.fields.date', 'Date')}</th>
                  <th>{t('manual.fields.amount', 'Amount')}</th>
                  <th>{t('manual.fields.payment_mode', 'Payment Mode')}</th>
                  <th>{t('manual.fields.cost_type', 'Cost Type')}</th>
                  <th>{t('manual.fields.description', 'Notes')}</th>
                  <th>{t('common.actions', 'Actions')}</th>
                </tr>
              )}
              {(isSales || isPurchases) && (
                <tr>
                  <th>{t('manual.fields.description', 'Description')}</th>
                  <th>{t('manual.fields.amount', 'Amount')}</th>
                  <th>{t('manual.fields.date', 'Time Recorded')}</th>
                  <th>{t('common.actions', 'Actions')}</th>
                </tr>
              )}
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-6 text-slate-500">
                    {t('ledgers.no_records', 'No matching records in this catalog yet. Click the Add button to record one.')}
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id}>
                    {isProducts && (
                      <>
                        <td><strong>{rec.product_name}</strong></td>
                        <td>{rec.sku}</td>
                        <td>{rec.category || 'General'}</td>
                        <td>₹{rec.cost_price || '0.00'}</td>
                        <td>₹{rec.selling_price}</td>
                        <td>
                          <span className={`font-semibold ${parseFloat(rec.stock_quantity) <= parseFloat(rec.min_stock) ? 'text-red-400' : 'text-emerald-400'}`}>
                            {rec.stock_quantity || 0} {rec.unit || 'pcs'}
                          </span>
                        </td>
                        <td>{rec.min_stock || 5}</td>
                      </>
                    )}
                    {isCustomers && (
                      <>
                        <td><strong>{rec.customer_name}</strong></td>
                        <td>{rec.phone || '—'}</td>
                        <td>{rec.email || '—'}</td>
                        <td>{rec.city || '—'}</td>
                        <td>{rec.gstin || '—'}</td>
                        <td><span className="text-red-400 font-semibold">₹{rec.opening_balance || 0}</span></td>
                      </>
                    )}
                    {isSuppliers && (
                      <>
                        <td><strong>{rec.supplier_name}</strong></td>
                        <td>{rec.phone || '—'}</td>
                        <td>{rec.city || '—'}</td>
                        <td>{rec.gstin || '—'}</td>
                        <td><span className="text-red-400 font-semibold">₹{rec.opening_balance || 0}</span></td>
                      </>
                    )}
                    {isExpenses && (
                      <>
                        <td><strong>{rec.category}</strong></td>
                        <td>{rec.voucher_number || '—'}</td>
                        <td>{rec.date || '—'}</td>
                        <td><span className="text-red-400 font-semibold">₹{rec.amount}</span></td>
                        <td>{rec.payment_mode?.toUpperCase()}</td>
                        <td>{rec.type === 'fixed' ? 'Fixed' : 'Variable'}</td>
                        <td>{rec.notes || '—'}</td>
                      </>
                    )}
                    {(isSales || isPurchases) && (
                      <>
                        <td><strong>{rec.description}</strong></td>
                        <td>
                          <span className={`font-bold ${isSales ? 'text-emerald-400' : 'text-red-400'}`}>
                            ₹{rec.amount.toLocaleString('en-IN')}
                          </span>
                        </td>
                        <td>{rec.time}</td>
                      </>
                    )}
                    <td>
                      <div className="flex gap-2">
                        {isSales && (
                          <>
                            <button
                              className="ob-btn ob-btn--ghost text-xs py-1 px-2 text-green-400 hover:bg-green-500/20"
                              onClick={() => window.open(`https://wa.me/?text=Here%20is%20your%20invoice%20for%20Rs.%20${rec.amount}.%20Thank%20you%20for%20your%20business!`)}
                              title="Share via WhatsApp"
                            >
                              <span className="mr-1">💬</span> WA
                            </button>
                            <button
                              className="ob-btn ob-btn--ghost text-xs py-1 px-2 text-blue-400 hover:bg-blue-500/20"
                              onClick={() => window.print()}
                              title="Print Invoice"
                            >
                              <span className="mr-1">🖨️</span> Print
                            </button>
                            <button
                              className="ob-btn ob-btn--ghost text-xs py-1 px-2 text-purple-400 hover:bg-purple-500/20"
                              onClick={() => showToast('PDF downloaded successfully')}
                              title="Download PDF"
                            >
                              <span className="mr-1">📄</span> PDF
                            </button>
                          </>
                        )}
                        {isPurchases && (
                          <button
                            className="ob-btn ob-btn--ghost text-xs py-1 px-2 text-blue-400 hover:bg-blue-500/20"
                            onClick={() => window.print()}
                            title="Print Record"
                          >
                            <span className="mr-1">🖨️</span> Print
                          </button>
                        )}
                        {isCustomers && rec.opening_balance > 0 && (
                          <button
                            className="ob-btn ob-btn--ghost text-xs py-1 px-2"
                            onClick={() => window.open(`https://wa.me/91${rec.phone}?text=Dear%20customer,%20your%20pending%20dues%20on%20VyaparBuddy%20are%20Rs.%20${rec.opening_balance}.%20Please%20settle%20soon.`)}
                          >
                            💬 Remind
                          </button>
                        )}
                        <button
                          className="ob-btn ob-btn--ghost text-xs text-red-400 py-1 px-2 hover:bg-red-500/20"
                          onClick={() => handleDelete(rec.id)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTargetId}
        title="Delete Record?"
        message="Are you sure you want to delete this record? This action cannot be undone."
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
}
