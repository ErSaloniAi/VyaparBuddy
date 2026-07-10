import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { employeeSchema } from '../formSchemas';
import { manualDataService } from '../../../../services/manualDataService';

export default function EmployeeForm({ onCancel, onSuccess }) {
  const [success, setSuccess] = useState(false);

  const defaultValues = manualDataService.getDraft('employees') || {
    employee_name: '',
    role: '',
    salary: '',
    phone: '',
    joining_date: new Date().toISOString().split('T')[0],
  };

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues,
  });

  const formValues = watch();

  useEffect(() => {
    if (isDirty) {
      manualDataService.saveDraft('employees', formValues);
    }
  }, [formValues, isDirty]);

  const getProgress = () => {
    const requiredFilled = [formValues.employee_name, formValues.role, formValues.salary, formValues.joining_date]
      .filter(Boolean).length;
    const optionalFilled = formValues.phone ? 1 : 0;
    return Math.min(Math.round(((requiredFilled * 2 + optionalFilled) / 9) * 100), 100);
  };

  const onSubmit = (data) => {
    const res = manualDataService.saveRecord('employees', data);
    if (res.success) {
      manualDataService.clearDraft('employees');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } else {
      alert(res.error || 'Failed to save record');
    }
  };

  const handleSaveDraft = () => {
    manualDataService.saveDraft('employees', formValues);
    manualDataService.updateStatus('employees', 'in_progress');
    alert('Draft saved successfully!');
    onCancel();
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear this form?')) {
      reset({
        employee_name: '',
        role: '',
        salary: '',
        phone: '',
        joining_date: new Date().toISOString().split('T')[0],
      });
      manualDataService.clearDraft('employees');
    }
  };

  if (success) {
    return (
      <div className="ob-form-success animate-scale-in">
        <span className="ob-form-success__icon">🎉</span>
        <h3>Employee Added!</h3>
        <p>Employee profile has been added to rosters.</p>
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
          <label className="ob-field__label">Employee Name *</label>
          <input
            className={`ob-field__input ${errors.employee_name ? 'ob-field__input--error' : ''}`}
            placeholder="e.g. Sunil Verma"
            {...register('employee_name')}
          />
          {errors.employee_name && <p className="ob-field__error">{errors.employee_name.message}</p>}
        </div>

        <div className="ob-field">
          <label className="ob-field__label">Role / Designation *</label>
          <input
            className={`ob-field__input ${errors.role ? 'ob-field__input--error' : ''}`}
            placeholder="e.g. Billing Executive"
            {...register('role')}
          />
          {errors.role && <p className="ob-field__error">{errors.role.message}</p>}
        </div>

        <div className="ob-form-row">
          <div className="ob-field">
            <label className="ob-field__label">Salary (Monthly INR) *</label>
            <input
              type="number"
              className={`ob-field__input ${errors.salary ? 'ob-field__input--error' : ''}`}
              placeholder="0"
              {...register('salary')}
            />
            {errors.salary && <p className="ob-field__error">{errors.salary.message}</p>}
          </div>
          <div className="ob-field">
            <label className="ob-field__label">Phone Number</label>
            <input
              className={`ob-field__input ${errors.phone ? 'ob-field__input--error' : ''}`}
              placeholder="e.g. 9988776655"
              maxLength={10}
              {...register('phone')}
            />
            {errors.phone && <p className="ob-field__error">{errors.phone.message}</p>}
          </div>
        </div>

        <div className="ob-field">
          <label className="ob-field__label">Joining Date *</label>
          <input
            type="date"
            className={`ob-field__input ${errors.joining_date ? 'ob-field__input--error' : ''}`}
            {...register('joining_date')}
          />
          {errors.joining_date && <p className="ob-field__error">{errors.joining_date.message}</p>}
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
          Save Employee
        </button>
      </div>
    </form>
  );
}
