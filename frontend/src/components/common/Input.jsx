import React from 'react';
import './Input.css';

/**
 * Standardized Reusable Input & Form Field Component
 */
export default function Input({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  id,
  name,
  type = 'text',
  as = 'input',
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  className = '',
  children, // For select options
  ...rest
}) {
  const inputId = id || name || `vb-input-${Math.random().toString(36).substr(2, 9)}`;

  const Component = as;

  return (
    <div className={`vb-field ${error ? 'vb-field--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="vb-field__label">
          {label} {required && <span className="vb-field__required">*</span>}
        </label>
      )}

      <div className="vb-field__input-wrapper">
        {leftIcon && <span className="vb-field__icon vb-field__icon--left">{leftIcon}</span>}
        
        <Component
          id={inputId}
          name={name}
          type={as === 'input' ? type : undefined}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`vb-field__control ${leftIcon ? 'has-left-icon' : ''} ${
            rightIcon ? 'has-right-icon' : ''
          }`}
          {...rest}
        >
          {children}
        </Component>

        {rightIcon && <span className="vb-field__icon vb-field__icon--right">{rightIcon}</span>}
      </div>

      {error && <span className="vb-field__error">{error}</span>}
      {!error && helperText && <span className="vb-field__helper">{helperText}</span>}
    </div>
  );
}
