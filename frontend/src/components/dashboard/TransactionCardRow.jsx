import React from 'react';

export default function TransactionCardRow({ partyName, date, amount, status = 'paid', type = 'sale', onMarkPaid, onRemindWhatsApp }) {
  const getStatusPill = (st) => {
    const s = (st || 'paid').toLowerCase();
    if (s === 'paid') return <span className="dp-status-pill dp-status-pill--paid">✓ Paid</span>;
    if (s === 'unpaid' || s === 'overdue') return <span className="dp-status-pill dp-status-pill--overdue">⚠ Overdue</span>;
    return <span className="dp-status-pill dp-status-pill--pending">⏳ Pending</span>;
  };

  return (
    <div style={{
      background: '#0F172A',
      border: '1px solid #1E293B',
      borderRadius: '12px',
      padding: '12px 16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
      transition: 'border-color 0.2s ease'
    }}>
      <div>
        <strong style={{ fontSize: '14px', color: '#F8FAFC', display: 'block', fontWeight: 700 }}>
          {partyName || 'Counter Customer'}
        </strong>
        <span style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px', display: 'block' }}>
          {date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Today'} • {type.toUpperCase()}
        </span>
      </div>

      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
        <strong className="tabular-nums" style={{ fontSize: '15px', fontWeight: 800, color: type === 'sale' ? '#10B981' : '#F8FAFC' }}>
          ₹{parseFloat(amount || 0).toLocaleString('en-IN')}
        </strong>
        {getStatusPill(status)}
      </div>
    </div>
  );
}
