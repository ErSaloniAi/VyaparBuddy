import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { expenseSchema } from '../formSchemas';
import { manualDataService } from '../../../../services/manualDataService';

export default function ExpenseForm({ onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);

  const defaultValues = manualDataService.getDraft('expenses') || {
    date: new Date().toISOString().split('T')[0],
    category: '',
    amount: '',
    payment_mode: 'Cash',
    description: '',
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues,
  });

  const formValues = watch();

  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft('expenses', formValues);
    }
  }, [formValues, isDirty]);

  const getProgress = () => {
    const requiredFilled = [formValues.date, formValues.category, formValues.amount, formValues.payment_mode]
      .filter(Boolean).length;
    const optionalFilled = formValues.description ? 1 : 0;
    return Math.min(Math.round(((requiredFilled * 2 + optionalFilled) / 9) * 100), 100);
  };

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord('expenses', data);
    if (res.success) {
      manualDataService.clearDraft('expenses');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft('expenses', formValues);
    manualDataService.updateStatus('expenses', 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({
        date: new Date().toISOString().split('T')[0],
        category: '',
        amount: '',
        payment_mode: 'Cash',
        description: '',
      });
      manualDataService.clearDraft('expenses');
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Expense Saved!</h3>
        <p>Expense record has been added to accounts.</p>
      </div>
    );
  }

  return (
    <form className="ob-manual-form" onSubmit={handleSubmit(onSubmit)}>
      <div className="ob-form-progress">
        <span className="ob-form-progress__label">Form Completion: {getProgress()}%</span>
        <div className="ob-form-progress__track">
          <div className="ob-form-progress__bar" style={{ width: `${getProgress()}%` }} />
        </div>
      </div>

      <div className="ob-form-body">
        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Date *</label>
            <input
              type="date"
              className={`ob-field__input ${errors.date ? 'ob-field__input--error' : ''}`}
              {...register('date')}
            />
            {errors.date && <p className="ob-field__error">{errors.date.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Category *</label>
            <select
              className={`ob-field__input ob-field__select ${errors.category ? 'ob-field__input--error' : ''}`}
              {...register('category')}
            >
              <option value="">Select Category</option>
              <option value="Rent">Shop Rent</option>
              <option value="Electricity">Electricity Bill</option>
              <option value="Salary">Staff Wages</option>
              <option value="Tea & Snacks">Tea & Snacks</option>
              <option value="Office Supplies">Office Stationery</option>
              <option value="Other">Other Expenses</option>
            </select>
            {errors.category && <p className="ob-field__error">{errors.category.message}</p>}
          </div>
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Amount (INR) *</label>
            <input
              type="number"
              className={`ob-field__input ${errors.amount ? 'ob-field__input--error' : ''}`}
              placeholder="0"
              {...register('amount')}
            />
            {errors.amount && <p className="ob-field__error">{errors.amount.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Payment Mode *</label>
            <select className="ob-field__input ob-field__select" {...register('payment_mode')}>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
            </select>
          </div>
        </div>

        <div className="ob-field">
          <label className="ob-field__label">Description</label>
          <textarea
            className="ob-field__input ob-field__textarea"
            rows="3"
            placeholder="e.g. Paid tea vendor for June"
            {...register('description')}
          />
        </div>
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
          Save Expense
        </button>
      </div>
    </form>
  );
}
