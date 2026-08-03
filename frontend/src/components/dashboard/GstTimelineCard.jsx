import React from 'react';
import { useTranslation } from 'react-i18next';

export default function GstTimelineCard({ onPrepareReport }) {
  const { t } = useTranslation();
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  // GSTR-1 due on 11th of every month
  const gstr1DueDate = new Date(year, month, 11);
  if (today > gstr1DueDate) gstr1DueDate.setMonth(month + 1);

  // GSTR-3B due on 20th of every month
  const gstr3bDueDate = new Date(year, month, 20);
  if (today > gstr3bDueDate) gstr3bDueDate.setMonth(month + 1);

  const daysDiff = (target) => Math.ceil((target - today) / (1000 * 60 * 60 * 24));

  const gstr1Days = daysDiff(gstr1DueDate);
  const gstr3bDays = daysDiff(gstr3bDueDate);

  const getUrgencyBadge = (days) => {
    if (days <= 3) return { label: t('gst.critical', 'CRITICAL'), color: '#EF4444', bg: '#EF444420' };
    if (days <= 7) return { label: t('gst.warning', 'WARNING'), color: '#F59E0B', bg: '#F59E0B20' };
    return { label: t('gst.on_track', 'ON TRACK'), color: '#10B981', bg: '#10B98120' };
  };

  const b1 = getUrgencyBadge(gstr1Days);
  const b3b = getUrgencyBadge(gstr3bDays);

  return (
    <div style={{
      background: '#0F172A',
      border: '1px solid #1E293B',
      borderRadius: '14px',
      padding: '16px 20px',
      marginTop: '16px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px' }}>🏛️</span>
          <strong style={{ fontSize: '14px', color: '#F8FAFC', fontWeight: 700 }}>
            {t('gst.title', 'GST Compliance Deadlines')}
          </strong>
        </div>
        <button
          onClick={onPrepareReport}
          style={{
            background: 'linear-gradient(135deg, #FF6B35, #F59E0B)',
            color: '#FFF',
            border: 'none',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '11px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          📄 {t('gst.prepare', 'Prepare GST Report')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        {/* GSTR-1 */}
        <div style={{ background: '#1E293B50', padding: '10px 14px', borderRadius: '10px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#CBD5E1' }}>
              {t('gst.gstr1', 'GSTR-1 (Outward Sales)')}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '6px', color: b1.color, background: b1.bg }}>
              {b1.label}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {t('gst.due_11th', 'Due: 11th of month')} ({gstr1Days} {t('gst.days_remaining', 'days remaining')})
          </div>
        </div>

        {/* GSTR-3B */}
        <div style={{ background: '#1E293B50', padding: '10px 14px', borderRadius: '10px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#CBD5E1' }}>
              {t('gst.gstr3b', 'GSTR-3B (Monthly Summary)')}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '6px', color: b3b.color, background: b3b.bg }}>
              {b3b.label}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
            {t('gst.due_20th', 'Due: 20th of month')} ({gstr3bDays} {t('gst.days_remaining', 'days remaining')})
          </div>
        </div>
      </div>
    </div>
  );
}
