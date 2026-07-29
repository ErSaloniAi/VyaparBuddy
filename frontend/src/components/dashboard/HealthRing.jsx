import React from 'react';

export default function HealthRing({ percentage = 100, size = 64, strokeWidth = 6, label, valText, color = '#10B981', subtext }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const validPct = Math.min(100, Math.max(0, percentage));
  const strokeDashoffset = circumference - (validPct / 100) * circumference;

  return (
    <div style={{
      background: '#0F172A',
      border: '1px solid #1E293B',
      borderRadius: '14px',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
    }}>
      <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1E293B"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
          />
        </svg>
        <span style={{ position: 'absolute', fontSize: '12px', fontWeight: 800, color: '#F8FAFC' }}>
          {validPct}%
        </span>
      </div>
      <div>
        <span style={{ fontSize: '11px', fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}
        </span>
        <div style={{ fontSize: '16px', fontWeight: 800, color: '#F8FAFC', marginTop: '2px' }} className="tabular-nums">
          {valText}
        </div>
        {subtext && <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>{subtext}</div>}
      </div>
    </div>
  );
}
