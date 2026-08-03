import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Info, Trash2, X } from 'lucide-react';
import './ConfirmDialog.css';

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  variant = 'danger', // 'danger' | 'warning' | 'info'
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();

  const displayTitle = title || t('common.are_you_sure', 'Are you sure?');
  const displayMessage = message || t('common.cannot_undo', 'This action cannot be undone.');
  const displayConfirm = confirmText || t('common.confirm', 'Confirm');
  const displayCancel = cancelText || t('common.cancel', 'Cancel');
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onCancel();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const renderIcon = () => {
    switch (variant) {
      case 'danger':
        return <Trash2 className="confirm-dialog-icon danger" />;
      case 'warning':
        return <AlertTriangle className="confirm-dialog-icon warning" />;
      default:
        return <Info className="confirm-dialog-icon info" />;
    }
  };

  return (
    <div
      className="confirm-dialog-backdrop"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className={`confirm-dialog-card variant-${variant}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="confirm-dialog-close"
          onClick={onCancel}
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        <div className="confirm-dialog-header">
          <div className={`confirm-dialog-icon-wrapper variant-${variant}`}>
            {renderIcon()}
          </div>
          <div>
            <h3 id="confirm-dialog-title" className="confirm-dialog-title">
              {displayTitle}
            </h3>
            <p id="confirm-dialog-message" className="confirm-dialog-message">
              {displayMessage}
            </p>
          </div>
        </div>

        <div className="confirm-dialog-actions">
          <button
            type="button"
            className="confirm-dialog-btn cancel"
            onClick={onCancel}
          >
            {displayCancel}
          </button>
          <button
            type="button"
            className={`confirm-dialog-btn confirm variant-${variant}`}
            onClick={onConfirm}
          >
            {displayConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
