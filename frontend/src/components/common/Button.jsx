import React from 'react';
import './Button.css';

/**
 * Standardized Reusable Button Component
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  type = 'button',
  onClick,
  className = '',
  ...rest
}) {
  const isButtonDisabled = isDisabled || isLoading;

  return (
    <button
      type={type}
      disabled={isButtonDisabled}
      onClick={onClick}
      className={`vb-btn vb-btn--${variant} vb-btn--${size} ${fullWidth ? 'vb-btn--full' : ''} ${
        isLoading ? 'vb-btn--loading' : ''
      } ${className}`}
      {...rest}
    >
      {isLoading ? (
        <span className="vb-btn__spinner" aria-hidden="true" />
      ) : (
        leftIcon && <span className="vb-btn__icon vb-btn__icon--left">{leftIcon}</span>
      )}
      <span className="vb-btn__label">{children}</span>
      {!isLoading && rightIcon && (
        <span className="vb-btn__icon vb-btn__icon--right">{rightIcon}</span>
      )}
    </button>
  );
}
