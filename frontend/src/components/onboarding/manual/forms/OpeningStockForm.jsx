import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { openingStockSchema } from '../formSchemas';
import { manualDataService } from '../../../../services/manualDataService';

export default function OpeningStockForm({ onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);

  const defaultValues = manualDataService.getDraft('opening_stock') || {
    product_name: '',
    quantity: '',
    unit_cost: '',
    warehouse_location: '',
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(openingStockSchema),
    defaultValues,
  });

  const formValues = watch();

  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft('opening_stock', formValues);
    }
  }, [formValues, isDirty]);

  const getProgress = () => {
    const requiredFilled = [formValues.product_name, formValues.quantity, formValues.unit_cost]
      .filter(Boolean).length;
    const optionalFilled = formValues.warehouse_location ? 1 : 0;
    return Math.min(Math.round(((requiredFilled * 2.5 + optionalFilled) / 8.5) * 100), 100);
  };

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord('opening_stock', data);
    if (res.success) {
      manualDataService.clearDraft('opening_stock');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft('opening_stock', formValues);
    manualDataService.updateStatus('opening_stock', 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({
        product_name: '',
        quantity: '',
        unit_cost: '',
        warehouse_location: '',
      });
      manualDataService.clearDraft('opening_stock');
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Stock Record Saved!</h3>
        <p>Opening stock record has been saved successfully.</p>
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
        <div className="ob-field">
          <label className="ob-field__label">Product Name *</label>
          <input
            className={`ob-field__input ${errors.product_name ? 'ob-field__input--error' : ''}`}
            placeholder="e.g. Tata Salt 1kg"
            {...register('product_name')}
          />
          {errors.product_name && <p className="ob-field__error">{errors.product_name.message}</p>}
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Stock Quantity *</label>
            <input
              type="number"
              className={`ob-field__input ${errors.quantity ? 'ob-field__input--error' : ''}`}
              placeholder="e.g. 50"
              {...register('quantity')}
            />
            {errors.quantity && <p className="ob-field__error">{errors.quantity.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Unit Purchase Cost (INR) *</label>
            <input
              type="number"
              step="any"
              className={`ob-field__input ${errors.unit_cost ? 'ob-field__input--error' : ''}`}
              placeholder="0.00"
              {...register('unit_cost')}
            />
            {errors.unit_cost && <p className="ob-field__error">{errors.unit_cost.message}</p>}
          </div>
        </div>

        <div className="ob-field">
          <label className="ob-field__label">Warehouse / Storage Location</label>
          <input
            className="ob-field__input"
            placeholder="e.g. Rack A-4 or Main Warehouse"
            {...register('warehouse_location')}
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
          Save Stock
        </button>
      </div>
    </form>
  );
}
