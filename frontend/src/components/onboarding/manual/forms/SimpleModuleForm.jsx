import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { manualDataService } from '../../../../services/manualDataService';

// ─── Zod Schemas for Simple Modules ─────────────────────────────────────────

const schemas = {
  pending_customer_payments: z.object({
    customer_name: z.string().min(2, 'Name is required'),
    amount_pending: z.coerce.number().min(1, 'Amount must be at least 1'),
  }),
  pending_supplier_payments: z.object({
    supplier_name: z.string().min(2, 'Name is required'),
    amount_pending: z.coerce.number().min(1, 'Amount must be at least 1'),
  }),
  opening_cash: z.object({
    cash_amount: z.coerce.number().min(0, 'Cash amount cannot be negative'),
  }),
  bank_accounts: z.object({
    bank_name: z.string().min(2, 'Bank name is required'),
    account_number: z.string().min(8, 'Must be at least 8 digits'),
    balance: z.coerce.number().min(0, 'Balance cannot be negative'),
  }),
  upi_accounts: z.object({
    upi_id: z.string().min(3, 'Invalid UPI ID format (e.g. name@bank)'),
    display_name: z.string().min(2, 'Name is required'),
  }),
};

export default function SimpleModuleForm({ moduleId, onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);
  const schema = schemas[moduleId];

  const defaultValues = manualDataService.getDraft(moduleId) || {};

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const formValues = watch();

  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft(moduleId, formValues);
    }
  }, [formValues, isDirty, moduleId]);

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord(moduleId, data);
    if (res.success) {
      manualDataService.clearDraft(moduleId);
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft(moduleId, formValues);
    manualDataService.updateStatus(moduleId, 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({});
      manualDataService.clearDraft(moduleId);
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Setup Completed!</h3>
        <p>Record has been stored successfully.</p>
      </div>
    );
  }

  return (
    <form className="ob-manual-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="ob-form-body">
        {/* Render fields dynamically based on the moduleId */}

        {moduleId === 'pending_customer_payments' && (
          <>
            <div className="ob-field">
              <label className="ob-field__label">Customer Name *</label>
              <input
                className={`ob-field__input ${errors.customer_name ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. John Doe"
                {...register('customer_name')}
              />
              {errors.customer_name && <p className="ob-field__error">{errors.customer_name.message}</p>}
            </div>
            <div className="ob-field">
              <label className="ob-field__label">Pending Amount (INR) *</label>
              <input
                type="number"
                className={`ob-field__input ${errors.amount_pending ? 'ob-field__input--error' : ''}`}
                placeholder="0"
                {...register('amount_pending')}
              />
              {errors.amount_pending && <p className="ob-field__error">{errors.amount_pending.message}</p>}
            </div>
          </>
        )}

        {moduleId === 'pending_supplier_payments' && (
          <>
            <div className="ob-field">
              <label className="ob-field__label">Supplier Name *</label>
              <input
                className={`ob-field__input ${errors.supplier_name ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. Acme Wholesale"
                {...register('supplier_name')}
              />
              {errors.supplier_name && <p className="ob-field__error">{errors.supplier_name.message}</p>}
            </div>
            <div className="ob-field">
              <label className="ob-field__label">Pending Amount (INR) *</label>
              <input
                type="number"
                className={`ob-field__input ${errors.amount_pending ? 'ob-field__input--error' : ''}`}
                placeholder="0"
                {...register('amount_pending')}
              />
              {errors.amount_pending && <p className="ob-field__error">{errors.amount_pending.message}</p>}
            </div>
          </>
        )}

        {moduleId === 'opening_cash' && (
          <div className="ob-field">
            <label className="ob-field__label">Cash in Hand (INR) *</label>
            <input
              type="number"
              className={`ob-field__input ${errors.cash_amount ? 'ob-field__input--error' : ''}`}
              placeholder="0"
              {...register('cash_amount')}
            />
            {errors.cash_amount && <p className="ob-field__error">{errors.cash_amount.message}</p>}
          </div>
        )}

        {moduleId === 'bank_accounts' && (
          <>
            <div className="ob-field">
              <label className="ob-field__label">Bank Name *</label>
              <input
                className={`ob-field__input ${errors.bank_name ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. State Bank of India"
                {...register('bank_name')}
              />
              {errors.bank_name && <p className="ob-field__error">{errors.bank_name.message}</p>}
            </div>
            <div className="ob-field">
              <label className="ob-field__label">Account Number *</label>
              <input
                className={`ob-field__input ${errors.account_number ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. 54012345678"
                {...register('account_number')}
              />
              {errors.account_number && <p className="ob-field__error">{errors.account_number.message}</p>}
            </div>
            <div className="ob-field">
              <label className="ob-field__label">Opening Balance (INR) *</label>
              <input
                type="number"
                className={`ob-field__input ${errors.balance ? 'ob-field__input--error' : ''}`}
                placeholder="0"
                {...register('balance')}
              />
              {errors.balance && <p className="ob-field__error">{errors.balance.message}</p>}
            </div>
          </>
        )}

        {moduleId === 'upi_accounts' && (
          <>
            <div className="ob-field">
              <label className="ob-field__label">UPI ID *</label>
              <input
                className={`ob-field__input ${errors.upi_id ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. bhim@upi or mobile@paytm"
                {...register('upi_id')}
              />
              {errors.upi_id && <p className="ob-field__error">{errors.upi_id.message}</p>}
            </div>
            <div className="ob-field">
              <label className="ob-field__label">Account Display Name *</label>
              <input
                className={`ob-field__input ${errors.display_name ? 'ob-field__input--error' : ''}`}
                placeholder="e.g. Business Primary UPI"
                {...register('display_name')}
              />
              {errors.display_name && <p className="ob-field__error">{errors.display_name.message}</p>}
            </div>
          </>
        )}
      </div>

      <div className="ob-form-actions">
        <button type="button" className="ob-btn ob-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="ob-btn ob-btn--ghost-accent" onClick={handleReset}>
          Reset
        </button>
        <button type="button" className="ob-btn ob-btn--secondary" onClick={handleSaveDraft}>
          Save Draft
        </button>
        <button type="submit" className="ob-btn ob-btn--primary">
          Save Settings
        </button>
      </div>
    </form>
  );
}
