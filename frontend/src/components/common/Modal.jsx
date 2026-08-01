import React, { useEffect } from 'react';
import Button from './Button';
import './Modal.css';

/**
 * Standardized Reusable Modal Component
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnOverlayClick = true,
  className = '',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget && closeOnOverlayClick) {
      onClose();
    }
  };

  return (
    <div className="vb-modal-overlay" onClick={handleOverlayClick} role="dialog" aria-modal="true">
      <div className={`vb-modal-container vb-modal--${size} ${className}`}>
        <div className="vb-modal__header">
          {title && <h3 className="vb-modal__title">{title}</h3>}
          <button
            type="button"
            className="vb-modal__close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="vb-modal__body">{children}</div>

        {footer && <div className="vb-modal__footer">{footer}</div>}
      </div>
    </div>
  );
}
