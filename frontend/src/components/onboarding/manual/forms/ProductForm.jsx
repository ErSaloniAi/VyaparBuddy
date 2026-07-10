import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productSchema } from '../formSchemas';
import { manualDataService } from '../../../../services/manualDataService';

export default function ProductForm({ onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);

  const defaultValues = manualDataService.getDraft('products') || {
    product_name: '',
    sku: '',
    category: '',
    selling_price: '',
    cost_price: '',
    stock_quantity: '',
    unit: 'PCS',
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues,
  });

  const formValues = watch();

  // Autosave to drafts in localStorage
  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft('products', formValues);
    }
  }, [formValues, isDirty]);

  // Dynamic progress calculation based on filled fields
  const getProgress = () => {
    const requiredFilled = formValues.product_name && formValues.selling_price !== '' ? 1 : 0;
    const optionalFilled = [formValues.sku, formValues.category, formValues.cost_price, formValues.stock_quantity]
      .filter(Boolean).length;
    return Math.min(Math.round(((requiredFilled * 2 + optionalFilled) / 6) * 100), 100);
  };

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord('products', data);
    if (res.success) {
      manualDataService.clearDraft('products');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft('products', formValues);
    manualDataService.updateStatus('products', 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({
        product_name: '',
        sku: '',
        category: '',
        selling_price: '',
        cost_price: '',
        stock_quantity: '',
        unit: 'PCS',
      });
      manualDataService.clearDraft('products');
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Product Added!</h3>
        <p>Your product record has been saved successfully.</p>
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
            placeholder="e.g. Parle-G 100g"
            {...register('product_name')}
          />
          {errors.product_name && <p className="ob-field__error">{errors.product_name.message}</p>}
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">SKU / Barcode</label>
            <input
              className="ob-field__input"
              placeholder="e.g. 8901719101234"
              {...register('sku')}
            />
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Category</label>
            <input
              className="ob-field__input"
              placeholder="e.g. Biscuits"
              {...register('category')}
            />
          </div>
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Selling Price (INR) *</label>
            <input
              type="number"
              step="any"
              className={`ob-field__input ${errors.selling_price ? 'ob-field__input--error' : ''}`}
              placeholder="0.00"
              {...register('selling_price')}
            />
            {errors.selling_price && <p className="ob-field__error">{errors.selling_price.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Cost Price (INR)</label>
            <input
              type="number"
              step="any"
              className={`ob-field__input ${errors.cost_price ? 'ob-field__input--error' : ''}`}
              placeholder="0.00"
              {...register('cost_price')}
            />
            {errors.cost_price && <p className="ob-field__error">{errors.cost_price.message}</p>}
          </div>
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Stock Quantity</label>
            <input
              type="number"
              className={`ob-field__input ${errors.stock_quantity ? 'ob-field__input--error' : ''}`}
              placeholder="0"
              {...register('stock_quantity')}
            />
            {errors.stock_quantity && <p className="ob-field__error">{errors.stock_quantity.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Unit</label>
            <select className="ob-field__input ob-field__select" {...register('unit')}>
              <option value="PCS">Pieces (PCS)</option>
              <option value="KG">Kilogram (KG)</option>
              <option value="LTR">Litre (LTR)</option>
              <option value="BOX">Box (BOX)</option>
              <option value="NOS">Numbers (NOS)</option>
            </select>
          </div>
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
          Save Product
        </button>
      </div>
    </form>
  );
}
