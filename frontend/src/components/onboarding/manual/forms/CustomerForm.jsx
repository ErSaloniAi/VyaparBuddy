import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { customerSchema } from '../formSchemas';
import { manualDataService } from '../../../../services/manualDataService';

export default function CustomerForm({ onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);

  const defaultValues = manualDataService.getDraft('customers') || {
    customer_name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    gstin: '',
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues,
  });

  const formValues = watch();

  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft('customers', formValues);
    }
  }, [formValues, isDirty]);

  const getProgress = () => {
    const requiredFilled = formValues.customer_name ? 1 : 0;
    const optionalFilled = [formValues.phone, formValues.email, formValues.address, formValues.city, formValues.gstin]
      .filter(Boolean).length;
    return Math.min(Math.round(((requiredFilled * 3 + optionalFilled) / 8) * 100), 100);
  };

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord('customers', data);
    if (res.success) {
      manualDataService.clearDraft('customers');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft('customers', formValues);
    manualDataService.updateStatus('customers', 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({
        customer_name: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        gstin: '',
      });
      manualDataService.clearDraft('customers');
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Customer Added!</h3>
        <p>Your customer profile has been saved.</p>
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
          <label className="ob-field__label">Customer Name *</label>
          <input
            className={`ob-field__input ${errors.customer_name ? 'ob-field__input--error' : ''}`}
            placeholder="e.g. Ramesh Patel"
            {...register('customer_name')}
          />
          {errors.customer_name && <p className="ob-field__error">{errors.customer_name.message}</p>}
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Phone Number</label>
            <input
              className={`ob-field__input ${errors.phone ? 'ob-field__input--error' : ''}`}
              placeholder="e.g. 9876543210"
              maxLength={10}
              {...register('phone')}
            />
            {errors.phone && <p className="ob-field__error">{errors.phone.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Email Address</label>
            <input
              type="email"
              className={`ob-field__input ${errors.email ? 'ob-field__input--error' : ''}`}
              placeholder="e.g. ramesh@gmail.com"
              {...register('email')}
            />
            {errors.email && <p className="ob-field__error">{errors.email.message}</p>}
          </div>
        </div>

        <div className="ob-field">
          <label className="ob-field__label">Address</label>
          <input
            className="ob-field__input"
            placeholder="e.g. 402, Shivam Apartments"
            {...register('address')}
          />
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">City</label>
            <input
              className="ob-field__input"
              placeholder="e.g. Surat"
              {...register('city')}
            />
          </div>
          <div className="ob-field">
            <label className="ob-field__label">GSTIN (Optional)</label>
            <input
              className={`ob-field__input ${errors.gstin ? 'ob-field__input--error' : ''}`}
              placeholder="e.g. 24ABCDE1234F1Z5"
              maxLength={15}
              {...register('gstin')}
            />
            {errors.gstin && <p className="ob-field__error">{errors.gstin.message}</p>}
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
          Save Customer
        </button>
      </div>
    </form>
  );
}
