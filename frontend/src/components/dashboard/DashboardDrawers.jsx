import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { dashboardService } from '../../services/dashboardService';
import { manualDataService } from '../../services/manualDataService';
import './DashboardDrawers.css';

// ─── Zod Schemas for Enterprise Data ──────────────────────────────────────────

const saleInvoiceSchema = z.object({
  invoice_number: z.string().min(1, 'Invoice number is required'),
  date: z.string().min(1, 'Date is required'),
  customer_name: z.string().min(1, 'Customer name or Cash Sale selection is required'),
  payment_status: z.enum(['paid', 'partial', 'unpaid']),
  payment_mode: z.enum(['cash', 'bank', 'upi']),
  amount_paid: z.coerce.number().min(0).optional(),
  items: z.array(z.object({
    name: z.string().min(1, 'Item name required'),
    qty: z.coerce.number().min(1, 'Min quantity is 1'),
    rate: z.coerce.number().min(0.01, 'Min rate is ₹0.01'),
    gst_rate: z.coerce.number().default(18),
  })).min(1, 'At least one item is required'),
  notes: z.string().optional(),
});

const purchaseOrderSchema = z.object({
  bill_number: z.string().min(1, 'Bill number is required'),
  date: z.string().min(1, 'Date is required'),
  supplier_name: z.string().min(1, 'Supplier selection is required'),
  payment_status: z.enum(['paid', 'partial', 'unpaid']),
  payment_mode: z.enum(['cash', 'bank', 'upi']),
  amount_paid: z.coerce.number().min(0).optional(),
  items: z.array(z.object({
    name: z.string().min(1, 'Item name required'),
    qty: z.coerce.number().min(1, 'Min quantity is 1'),
    rate: z.coerce.number().min(0.01, 'Min rate is ₹0.01'),
    gst_rate: z.coerce.number().default(18),
  })).min(1, 'At least one item is required'),
  notes: z.string().optional(),
});

const expenseSchema = z.object({
  voucher_number: z.string().min(1, 'Voucher number is required'),
  date: z.string().min(1, 'Date is required'),
  category: z.string().min(1, 'Category is required'),
  amount: z.coerce.number().min(1, 'Amount must be at least ₹1'),
  payment_mode: z.enum(['cash', 'bank', 'upi']),
  type: z.enum(['fixed', 'variable']),
  notes: z.string().optional(),
});

const paymentSchema = z.object({
  ref_number: z.string().min(1, 'Reference number is required'),
  date: z.string().min(1, 'Date is required'),
  party_name: z.string().min(1, 'Party selection is required'),
  amount: z.coerce.number().min(1, 'Amount must be at least ₹1'),
  payment_mode: z.enum(['cash', 'bank', 'upi']),
  notes: z.string().optional(),
});

const productSchema = z.object({
  product_name: z.string().min(2, 'Product Name is required'),
  sku: z.string().min(1, 'SKU code is required'),
  category: z.string().optional(),
  unit: z.string().default('pcs'),
  cost_price: z.coerce.number().min(0, 'Cost price cannot be negative'),
  selling_price: z.coerce.number().min(1, 'Selling price must be at least ₹1'),
  tax_rate: z.coerce.number().default(18),
  stock_quantity: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  min_stock: z.coerce.number().int().min(0, 'Reorder level cannot be negative'),
  description: z.string().optional(),
});

const customerSchema = z.object({
  customer_name: z.string().min(2, 'Customer name is required'),
  phone: z.string().regex(/^\d{10}$|^$/, 'Phone must be a 10-digit number or empty'),
  email: z.string().email('Invalid email address').or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().default('Gujarat'),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$|^$/, 'Invalid GSTIN format').or(z.literal('')),
  opening_balance: z.coerce.number().default(0),
});

const supplierSchema = z.object({
  supplier_name: z.string().min(2, 'Supplier name is required'),
  phone: z.string().regex(/^\d{10}$|^$/, 'Phone must be a 10-digit number or empty'),
  email: z.string().email('Invalid email address').or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().default('Gujarat'),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$|^$/, 'Invalid GSTIN format').or(z.literal('')),
  opening_balance: z.coerce.number().default(0),
});

export default function DashboardDrawers({ activeDrawer, onClose, onSuccess }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && activeDrawer) {
        onClose();
      }
    };
    if (activeDrawer) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer, onClose]);

  if (!activeDrawer) return null;
  return (
    <DashboardDrawersInner
      activeDrawer={activeDrawer}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}

function DashboardDrawersInner({ activeDrawer, onClose, onSuccess }) {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [productsList, setProductsList] = useState([]);

  // Fetch list of items for dropdowns
  useEffect(() => {
    setCustomers(manualDataService.getRecords('customers'));
    setSuppliers(manualDataService.getRecords('suppliers'));
    setProductsList(manualDataService.getRecords('products'));
  }, [activeDrawer]);


  // Determine width variant and correct validation schema
  const isSale = activeDrawer === 'sale' || activeDrawer === 'invoice';
  const isPurchase = activeDrawer === 'purchase';
  const isExpense = activeDrawer === 'expense';
  const isPaymentIn = activeDrawer === 'payment_in';
  const isPaymentOut = activeDrawer === 'payment_out';
  const isProduct = activeDrawer === 'product';
  const isCustomer = activeDrawer === 'customer';
  const isSupplier = activeDrawer === 'supplier';

  let schema;
  let defaultValues;

  if (isSale) {
    schema = saleInvoiceSchema;
    defaultValues = {
      invoice_number: 'INV-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toISOString().substring(0, 10),
      customer_name: 'Cash Sale',
      payment_status: 'paid',
      payment_mode: 'cash',
      amount_paid: 0,
      items: [{ name: '', qty: 1, rate: 0, gst_rate: 18 }],
      notes: '',
    };
  } else if (isPurchase) {
    schema = purchaseOrderSchema;
    defaultValues = {
      bill_number: 'BILL-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toISOString().substring(0, 10),
      supplier_name: '',
      payment_status: 'paid',
      payment_mode: 'bank',
      amount_paid: 0,
      items: [{ name: '', qty: 1, rate: 0, gst_rate: 18 }],
      notes: '',
    };
  } else if (isExpense) {
    schema = expenseSchema;
    defaultValues = {
      voucher_number: 'VCH-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toISOString().substring(0, 10),
      category: 'Rent',
      amount: '',
      payment_mode: 'bank',
      type: 'fixed',
      notes: '',
    };
  } else if (isPaymentIn || isPaymentOut) {
    schema = paymentSchema;
    defaultValues = {
      ref_number: 'REF-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toISOString().substring(0, 10),
      party_name: '',
      amount: '',
      payment_mode: 'upi',
      notes: '',
    };
  } else if (isProduct) {
    schema = productSchema;
    defaultValues = {
      product_name: '',
      sku: 'SKU-' + Math.floor(10000 + Math.random() * 90000),
      category: 'General',
      unit: 'pcs',
      cost_price: '',
      selling_price: '',
      tax_rate: 18,
      stock_quantity: '',
      min_stock: '5',
      description: '',
    };
  } else if (isCustomer) {
    schema = customerSchema;
    defaultValues = { customer_name: '', phone: '', email: '', address: '', city: '', state: 'Gujarat', gstin: '', opening_balance: 0 };
  } else if (isSupplier) {
    schema = supplierSchema;
    defaultValues = { supplier_name: '', phone: '', email: '', address: '', city: '', state: 'Gujarat', gstin: '', opening_balance: 0 };
  }

  const fallbackSchema = z.object({});

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema || fallbackSchema),
    defaultValues: defaultValues || {},
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  // Watch items to dynamically calculate invoice totals
  const watchedItems = watch('items') || [];
  const calculatedTotal = watchedItems.reduce((acc, item) => {
    const qty = parseFloat(item.qty) || 0;
    const rate = parseFloat(item.rate) || 0;
    const gstRate = parseFloat(item.gst_rate) || 0;
    const base = qty * rate;
    const gst = base * (gstRate / 100);
    return acc + base + gst;
  }, 0);

  const handleProductSelect = (index, val, isSaleContext) => {
    const product = productsList.find(p => p.product_name === val);
    if (product) {
      setValue(`items.${index}.rate`, isSaleContext ? (product.selling_price || 0) : (product.cost_price || 0));
      setValue(`items.${index}.gst_rate`, product.tax_rate || 18);
    }
  };

  const onSubmit = (data) => {
    try {
      if (isSale) {
        manualDataService.saveRecord('sales', {
          ...data,
          total_amount: calculatedTotal,
          date: data.date || new Date().toISOString().substring(0, 10)
        });
        dashboardService.saveEntry('sale', calculatedTotal, `Sale Invoice ${data.invoice_number} to ${data.customer_name}`);
        // If unpaid or partial, record the outstanding collection task
        if (data.payment_status !== 'paid') {
          const outstanding = calculatedTotal - (parseFloat(data.amount_paid) || 0);
          dashboardService.saveEntry('payment_in', outstanding, `Outstanding balance for Sale ${data.invoice_number}`);
        }
        onSuccess(`Sale Invoice ${data.invoice_number} recorded successfully.`);
      } else if (isPurchase) {
        dashboardService.saveEntry('purchase', calculatedTotal, `Purchase Bill ${data.bill_number} from ${data.supplier_name}`);
        if (data.payment_status !== 'paid') {
          const outstanding = calculatedTotal - (parseFloat(data.amount_paid) || 0);
          dashboardService.saveEntry('payment_out', outstanding, `Pending Payable for Bill ${data.bill_number}`);
        }
        onSuccess(`Purchase Bill ${data.bill_number} logged successfully.`);
      } else if (isExpense) {
        dashboardService.saveEntry('expense', data.amount, `Expense: ${data.category} (Voucher ${data.voucher_number})`);
        onSuccess(`Expense voucher ${data.voucher_number} saved.`);
      } else if (isPaymentIn) {
        dashboardService.saveEntry('payment_in', data.amount, `Payment received from ${data.party_name} (Ref ${data.ref_number})`);
        onSuccess(`Collection payment of ₹${data.amount} logged.`);
      } else if (isPaymentOut) {
        dashboardService.saveEntry('payment_out', data.amount, `Payment paid to ${data.party_name} (Ref ${data.ref_number})`);
        onSuccess(`Payment details saved.`);
      } else if (isProduct) {
        manualDataService.saveRecord('products', data);
        dashboardService.saveEntry('product', 0, `Added Product Catalog: ${data.product_name} (SKU: ${data.sku})`);
        onSuccess(`Product "${data.product_name}" added to catalog.`);
      } else if (isCustomer) {
        manualDataService.saveRecord('customers', data);
        onSuccess(`Customer "${data.customer_name}" profile created.`);
      } else if (isSupplier) {
        manualDataService.saveRecord('suppliers', data);
        onSuccess(`Supplier "${data.supplier_name}" profile created.`);
      }
      reset();
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  const getDrawerDetails = () => {
    if (isSale)         return { title: t('dashboard.drawers.sale_title', 'Create Sale Invoice'), icon: '🧾', wide: true };
    if (isPurchase)     return { title: t('dashboard.drawers.purchase_title', 'Record Purchase Order'), icon: '🛒', wide: true };
    if (isExpense)      return { title: t('dashboard.drawers.expense_title', 'Record Expense Voucher'), icon: '💸', wide: false };
    if (isPaymentIn)    return { title: t('dashboard.drawers.payment_in_title', 'Record Customer Collection'), icon: '💰', wide: false };
    if (isPaymentOut)   return { title: t('dashboard.drawers.payment_out_title', 'Record Supplier Payment'), icon: '🤝', wide: false };
    if (isProduct)      return { title: t('dashboard.drawers.product_title', 'Add Product to Catalog'), icon: '📦', wide: false };
    if (isCustomer)     return { title: t('dashboard.drawers.customer_title', 'Add Customer Profile'), icon: '👤', wide: false };
    if (isSupplier)     return { title: t('dashboard.drawers.supplier_title', 'Add Supplier Profile'), icon: '🚚', wide: false };
    return { title: t('dashboard.drawers.default_title', 'Entry Form'), icon: '📝', wide: false };
  };

  const details = getDrawerDetails();

  return (
    <div className="db-drawer-overlay" onClick={onClose} role="presentation">
      <div
        className={`db-drawer animate-slide-in-right ${details.wide ? 'db-drawer--wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        {/* Drawer Header */}
        <div className="db-drawer-header">
          <div className="db-drawer-title-wrap">
            <span className="db-drawer-icon">{details.icon}</span>
            <h3 id="drawer-title">{details.title}</h3>
          </div>
          <button className="db-drawer-close" onClick={onClose} aria-label="Close drawer">✕</button>
        </div>

        {/* Drawer Body Form */}
        <form className="db-drawer-form" onSubmit={handleSubmit(onSubmit)}>
          <datalist id="products-list">
            {productsList.map(p => <option key={p.id} value={p.product_name} />)}
          </datalist>
          <datalist id="customers-list">
            <option value="Cash Sale" />
            {customers.map(c => <option key={c.id} value={c.customer_name} />)}
          </datalist>
          <datalist id="suppliers-list">
            {suppliers.map(s => <option key={s.id} value={s.supplier_name} />)}
          </datalist>
          <div className="db-drawer-fields">

            {/* 🧾 Sale Invoice Form */}
            {isSale && (
              <>
                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.invoice_number', 'Invoice Number')}</label>
                    <input className="ob-field__input" {...register('invoice_number')} />
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.invoice_date', 'Invoice Date')}</label>
                    <input type="date" className="ob-field__input" {...register('date')} />
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('dashboard.drawers.customer_party_name', 'Customer / Party Name')}</label>
                  <input
                    list="customers-list"
                    placeholder={t('dashboard.drawers.customer_placeholder', 'Type or select customer...')}
                    className="ob-field__input"
                    {...register('customer_name')}
                  />
                </div>

                {/* Items Grid */}
                <div className="db-items-section">
                  <div className="db-items-section-header">
                    <h4>{t('dashboard.drawers.invoice_items', 'Invoice Items')}</h4>
                    <button
                      type="button"
                      className="db-add-item-btn"
                      onClick={() => append({ name: '', qty: 1, rate: 0, gst_rate: 18 })}
                    >
                      {t('dashboard.drawers.add_item_row', '+ Add Item Row')}
                    </button>
                  </div>

                  <div className="db-items-grid">
                    {fields.map((field, index) => (
                      <div key={field.id} className="db-item-row">
                        <div className="flex-[3]">
                          <input
                            list="products-list"
                            placeholder={t('dashboard.drawers.item_name_placeholder', 'Item Name (Search...)')}
                            className="ob-field__input"
                            {...register(`items.${index}.name`, {
                              onChange: (e) => handleProductSelect(index, e.target.value, true)
                            })}
                          />
                        </div>
                        <div className="flex-[1]">
                          <input
                            type="number"
                            placeholder={t('dashboard.drawers.qty_placeholder', 'Qty')}
                            className="ob-field__input"
                            {...register(`items.${index}.qty`)}
                          />
                        </div>
                        <div className="flex-[1.5]">
                          <input
                            type="number"
                            step="any"
                            placeholder={t('dashboard.drawers.rate_placeholder', 'Rate (₹)')}
                            className="ob-field__input"
                            {...register(`items.${index}.rate`)}
                          />
                        </div>
                        <div className="flex-[1.5]">
                          <select className="ob-field__input" {...register(`items.${index}.gst_rate`)}>
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18%</option>
                            <option value="28">28%</option>
                          </select>
                        </div>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            className="db-item-row-del"
                            onClick={() => remove(index)}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.payment_status', 'Payment Status')}</label>
                    <select className="ob-field__input" {...register('payment_status')}>
                      <option value="paid">{t('dashboard.drawers.status_paid', 'Fully Paid')}</option>
                      <option value="partial">{t('dashboard.drawers.status_partial', 'Partially Paid')}</option>
                      <option value="unpaid">{t('dashboard.drawers.status_unpaid', 'Unpaid / On Credit')}</option>
                    </select>
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.payment_mode', 'Payment Mode')}</label>
                    <select className="ob-field__input" {...register('payment_mode')}>
                      <option value="cash">{t('dashboard.drawers.mode_cash', '💵 Cash')}</option>
                      <option value="bank">{t('dashboard.drawers.mode_bank', '🏦 Bank Transfer')}</option>
                      <option value="upi">{t('dashboard.drawers.mode_upi', '📱 UPI / QR')}</option>
                    </select>
                  </div>
                </div>

                <div className="db-totals-box">
                  <div className="db-totals-line">
                    <span>{t('dashboard.drawers.grand_total', 'Grand Total (incl. GST)')}</span>
                    <strong>{formatINR(calculatedTotal)}</strong>
                  </div>
                </div>
              </>
            )}

            {/* 🛒 Purchase Order Form */}
            {isPurchase && (
              <>
                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Purchase Bill Number</label>
                    <input className="ob-field__input" {...register('bill_number')} />
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Bill Date</label>
                    <input type="date" className="ob-field__input" {...register('date')} />
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Supplier / Vendor</label>
                  <input
                    list="suppliers-list"
                    placeholder="Type or select supplier..."
                    className="ob-field__input"
                    {...register('supplier_name')}
                  />
                  {errors.supplier_name && <p className="ob-field__error">{errors.supplier_name.message}</p>}
                </div>

                {/* Items Grid */}
                <div className="db-items-section">
                  <div className="db-items-section-header">
                    <h4>Purchase Items</h4>
                    <button
                      type="button"
                      className="db-add-item-btn"
                      onClick={() => append({ name: '', qty: 1, rate: 0, gst_rate: 18 })}
                    >
                      + Add Item Row
                    </button>
                  </div>

                  <div className="db-items-grid">
                    {fields.map((field, index) => (
                      <div key={field.id} className="db-item-row">
                        <div className="flex-[3]">
                          <input
                            placeholder="Item Name"
                            className="ob-field__input"
                            {...register(`items.${index}.name`)}
                          />
                        </div>
                        <div className="flex-[1]">
                          <input
                            type="number"
                            placeholder="Qty"
                            className="ob-field__input"
                            {...register(`items.${index}.qty`)}
                          />
                        </div>
                        <div className="flex-[1.5]">
                          <input
                            type="number"
                            step="any"
                            placeholder="Cost Rate (₹)"
                            className="ob-field__input"
                            {...register(`items.${index}.rate`)}
                          />
                        </div>
                        <div className="flex-[1.5]">
                          <select className="ob-field__input" {...register(`items.${index}.gst_rate`)}>
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18%</option>
                            <option value="28">28%</option>
                          </select>
                        </div>
                        {fields.length > 1 && (
                          <button
                            type="button"
                            className="db-item-row-del"
                            onClick={() => remove(index)}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Payment Status</label>
                    <select className="ob-field__input" {...register('payment_status')}>
                      <option value="paid">Fully Paid</option>
                      <option value="partial">Partially Paid</option>
                      <option value="unpaid">Unpaid / Outstanding</option>
                    </select>
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Payment Mode</label>
                    <select className="ob-field__input" {...register('payment_mode')}>
                      <option value="bank">🏦 Bank Transfer</option>
                      <option value="cash">💵 Cash</option>
                      <option value="upi">📱 UPI / QR</option>
                    </select>
                  </div>
                </div>

                <div className="db-totals-box">
                  <div className="db-totals-line">
                    <span>Purchase Total (incl. GST)</span>
                    <strong>{formatINR(calculatedTotal)}</strong>
                  </div>
                </div>
              </>
            )}

            {/* 💸 Expense Form */}
            {isExpense && (
              <>
                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.voucher_number', 'Voucher Number')}</label>
                    <input className="ob-field__input" {...register('voucher_number')} />
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.expense_date', 'Date')}</label>
                    <input type="date" className="ob-field__input" {...register('date')} />
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('dashboard.drawers.expense_category', 'Expense Category')}</label>
                  <select className="ob-field__input" {...register('category')}>
                    <option value="Rent">{t('dashboard.drawers.cat_rent', '🏢 Monthly Shop Rent')}</option>
                    <option value="Salary">{t('dashboard.drawers.cat_salary', '👷 Employees Salary / Wages')}</option>
                    <option value="Utilities">{t('dashboard.drawers.cat_utilities', '💡 Electricity & Utilities')}</option>
                    <option value="Internet">{t('dashboard.drawers.cat_internet', '🌐 Internet & Broadband')}</option>
                    <option value="Transport">{t('dashboard.drawers.cat_transport', '🚚 Logistics & Transport')}</option>
                    <option value="Marketing">{t('dashboard.drawers.cat_marketing', '📢 Advertisement / Marketing')}</option>
                    <option value="Other">{t('dashboard.drawers.cat_other', '📦 Other Operational Expenses')}</option>
                  </select>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.amount_inr', 'Amount (INR) *')}</label>
                    <input
                      type="number"
                      step="any"
                      className={`ob-field__input ${errors.amount ? 'ob-field__input--error' : ''}`}
                      placeholder="₹ 0.00"
                      {...register('amount')}
                    />
                    {errors.amount && <p className="ob-field__error">{errors.amount.message}</p>}
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">{t('dashboard.drawers.cost_type', 'Cost Type')}</label>
                    <select className="ob-field__input" {...register('type')}>
                      <option value="fixed">{t('dashboard.drawers.cost_fixed', 'Fixed Cost (Stable)')}</option>
                      <option value="variable">{t('dashboard.drawers.cost_variable', 'Variable Cost (Fluctuates)')}</option>
                    </select>
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('dashboard.drawers.payment_mode', 'Payment Mode')}</label>
                  <select className="ob-field__input" {...register('payment_mode')}>
                    <option value="cash">{t('dashboard.drawers.mode_cash', '💵 Cash')}</option>
                    <option value="bank">{t('dashboard.drawers.mode_bank', '🏦 Bank Transfer')}</option>
                    <option value="upi">{t('dashboard.drawers.mode_upi', '📱 UPI / QR')}</option>
                  </select>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('dashboard.drawers.additional_notes', 'Additional Notes')}</label>
                  <textarea rows="3" className="ob-field__input" placeholder={t('dashboard.drawers.notes_placeholder', 'e.g. Paid to electricity board for June cycle')} {...register('notes')} />
                </div>
              </>
            )}

            {/* 💰 Customer Collection & Supplier Payments */}
            {(isPaymentIn || isPaymentOut) && (
              <>
                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Ref / Receipt Number</label>
                    <input className="ob-field__input" {...register('ref_number')} />
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Payment Date</label>
                    <input type="date" className="ob-field__input" {...register('date')} />
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{isPaymentIn ? 'Customer' : 'Supplier'}</label>
                  {isPaymentIn ? (
                    <select className="ob-field__input" {...register('party_name')}>
                      <option value="">-- Select Customer --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.customer_name}>{c.customer_name}</option>
                      ))}
                    </select>
                  ) : (
                    <select className="ob-field__input" {...register('party_name')}>
                      <option value="">-- Select Supplier --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.supplier_name}>{s.supplier_name}</option>
                      ))}
                    </select>
                  )}
                  {errors.party_name && <p className="ob-field__error">{errors.party_name.message}</p>}
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Amount (INR) *</label>
                  <input
                    type="number"
                    step="any"
                    className={`ob-field__input ${errors.amount ? 'ob-field__input--error' : ''}`}
                    placeholder="₹ 0.00"
                    {...register('amount')}
                  />
                  {errors.amount && <p className="ob-field__error">{errors.amount.message}</p>}
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Payment Mode</label>
                  <select className="ob-field__input" {...register('payment_mode')}>
                    <option value="upi">📱 UPI / QR</option>
                    <option value="cash">💵 Cash</option>
                    <option value="bank">🏦 Bank Transfer</option>
                  </select>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Remarks / Description</label>
                  <textarea rows="2" className="ob-field__input" placeholder="e.g. Clearing outstanding balance" {...register('notes')} />
                </div>
              </>
            )}

            {/* 📦 Product Form */}
            {isProduct && (
              <>
                <div className="ob-field">
                  <label className="ob-field__label">Product / Item Name *</label>
                  <input className={`ob-field__input ${errors.product_name ? 'ob-field__input--error' : ''}`} placeholder="e.g. Britannia Marie Gold 250g" {...register('product_name')} />
                  {errors.product_name && <p className="ob-field__error">{errors.product_name.message}</p>}
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">SKU / Item Code *</label>
                    <input className={`ob-field__input ${errors.sku ? 'ob-field__input--error' : ''}`} {...register('sku')} />
                    {errors.sku && <p className="ob-field__error">{errors.sku.message}</p>}
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Measurement Unit</label>
                    <select className="ob-field__input" {...register('unit')}>
                      <option value="pcs">Pieces (pcs)</option>
                      <option value="kg">Kilograms (kg)</option>
                      <option value="ltr">Liters (ltr)</option>
                      <option value="box">Box</option>
                      <option value="bundle">Bundle</option>
                    </select>
                  </div>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Cost Price (INR) *</label>
                    <input type="number" step="any" className={`ob-field__input ${errors.cost_price ? 'ob-field__input--error' : ''}`} placeholder="0.00" {...register('cost_price')} />
                    {errors.cost_price && <p className="ob-field__error">{errors.cost_price.message}</p>}
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Selling Price (INR) *</label>
                    <input type="number" step="any" className={`ob-field__input ${errors.selling_price ? 'ob-field__input--error' : ''}`} placeholder="0.00" {...register('selling_price')} />
                    {errors.selling_price && <p className="ob-field__error">{errors.selling_price.message}</p>}
                  </div>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">GST Rate (%)</label>
                    <select className="ob-field__input" {...register('tax_rate')}>
                      <option value="0">Exempt (0%)</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                      <option value="28">28%</option>
                    </select>
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Category</label>
                    <input className="ob-field__input" placeholder="e.g. Snacks" {...register('category')} />
                  </div>
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Initial Stock Qty</label>
                    <input type="number" className="ob-field__input" placeholder="0" {...register('stock_quantity')} />
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Min Reorder Level</label>
                    <input type="number" className="ob-field__input" placeholder="5" {...register('min_stock')} />
                  </div>
                </div>
              </>
            )}

            {/* 👥 Customer Form */}
            {isCustomer && (
              <>
                <div className="ob-field">
                  <label className="ob-field__label">Customer Name *</label>
                  <input className={`ob-field__input ${errors.customer_name ? 'ob-field__input--error' : ''}`} placeholder="e.g. Ramesh Sharma" {...register('customer_name')} />
                  {errors.customer_name && <p className="ob-field__error">{errors.customer_name.message}</p>}
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Mobile Phone Number</label>
                    <input className={`ob-field__input ${errors.phone ? 'ob-field__input--error' : ''}`} placeholder="10-digit mobile" {...register('phone')} />
                    {errors.phone && <p className="ob-field__error">{errors.phone.message}</p>}
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">GSTIN (Optional)</label>
                    <input className={`ob-field__input ${errors.gstin ? 'ob-field__input--error' : ''}`} placeholder="15-character GSTIN" {...register('gstin')} />
                    {errors.gstin && <p className="ob-field__error">{errors.gstin.message}</p>}
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Opening Balance Outstanding (INR)</label>
                  <input type="number" className="ob-field__input" placeholder="0.00" {...register('opening_balance')} />
                </div>
              </>
            )}

            {/* 🚚 Supplier Form */}
            {isSupplier && (
              <>
                <div className="ob-field">
                  <label className="ob-field__label">Supplier / Vendor Name *</label>
                  <input className={`ob-field__input ${errors.supplier_name ? 'ob-field__input--error' : ''}`} placeholder="e.g. Mahavir Distributors" {...register('supplier_name')} />
                  {errors.supplier_name && <p className="ob-field__error">{errors.supplier_name.message}</p>}
                </div>

                <div className="db-form-row">
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">Contact Number</label>
                    <input className={`ob-field__input ${errors.phone ? 'ob-field__input--error' : ''}`} placeholder="10-digit number" {...register('phone')} />
                    {errors.phone && <p className="ob-field__error">{errors.phone.message}</p>}
                  </div>
                  <div className="ob-field flex-1">
                    <label className="ob-field__label">GSTIN (Optional)</label>
                    <input className={`ob-field__input ${errors.gstin ? 'ob-field__input--error' : ''}`} placeholder="15-character GSTIN" {...register('gstin')} />
                    {errors.gstin && <p className="ob-field__error">{errors.gstin.message}</p>}
                  </div>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Opening Balance Payable (INR)</label>
                  <input type="number" className="ob-field__input" placeholder="0.00" {...register('opening_balance')} />
                </div>
              </>
            )}

          </div>

          <div className="db-drawer-footer">
            <button type="button" className="ob-btn ob-btn--ghost" onClick={onClose}>
              {t('dashboard.drawers.cancel', 'Cancel')}
            </button>
            <button type="submit" className="ob-btn ob-btn--primary">
              {t('dashboard.drawers.save_record', 'Save Record')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatINR(n) {
  return '₹' + (n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
