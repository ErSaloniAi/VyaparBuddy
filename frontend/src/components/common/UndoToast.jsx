import React, { useEffect } from 'react';

export default function UndoToast({ message, onUndo, onClose, duration = 5000 }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  return (
    <div style={{
      position: 'fixed',
      bottom: '80px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#0F172A',
      border: '1px solid #FF6B35',
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
      borderRadius: '12px',
      padding: '12px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      zIndex: 9999,
      animation: 'slideUp 0.3s ease-out'
    }}>
      <span style={{ fontSize: '13px', color: '#F8FAFC', fontWeight: 500 }}>
        {message}
      </span>
      {onUndo && (
        <button
          onClick={() => {
            onUndo();
            if (onClose) onClose();
          }}
          style={{
            background: '#FF6B35',
            color: '#FFF',
            border: 'none',
            padding: '4px 12px',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          ↩ Undo
        </button>
      )}
    </div>
  );
}
