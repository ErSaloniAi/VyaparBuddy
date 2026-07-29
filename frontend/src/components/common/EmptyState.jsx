import React from 'react';

export default function EmptyState({ icon = '📦', title = 'No records found', description, actionText, onAction }) {
  return (
    <div style={{
      background: '#0F172A',
      border: '1px border-dashed #334155',
      borderRadius: '14px',
      padding: '36px 20px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px'
    }}>
      <div style={{ fontSize: '36px', marginBottom: '4px' }}>{icon}</div>
      <strong style={{ fontSize: '15px', color: '#F8FAFC', fontWeight: 700 }}>{title}</strong>
      {description && <p style={{ fontSize: '12px', color: '#94A3B8', margin: 0, maxWidth: '300px', lineHeight: '1.4' }}>{description}</p>}
      {actionText && onAction && (
        <button
          onClick={onAction}
          style={{
            marginTop: '8px',
            background: 'linear-gradient(135deg, #FF6B35, #F59E0B)',
            color: '#FFF',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
