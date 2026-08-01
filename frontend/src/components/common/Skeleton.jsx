import React from 'react';
import './Skeleton.css';

/**
 * Reusable Skeleton Loaders for smooth async state feedback
 */
export function SkeletonText({ width = '100%', height = '16px', className = '' }) {
  return <div className={`vb-skeleton vb-skeleton--text ${className}`} style={{ width, height }} />;
}

export function SkeletonCard({ height = '180px', className = '' }) {
  return <div className={`vb-skeleton vb-skeleton--card ${className}`} style={{ height }} />;
}

export function SkeletonTable({ rows = 4, cols = 4, className = '' }) {
  return (
    <div className={`vb-skeleton-table ${className}`}>
      <div className="vb-skeleton-table__header">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonText key={i} height="20px" width={`${80 / cols}%`} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="vb-skeleton-table__row">
          {Array.from({ length: cols }).map((_, c) => (
            <SkeletonText key={c} height="14px" width={c === 0 ? '90%' : '70%'} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Skeleton({ variant = 'text', width, height, className = '' }) {
  if (variant === 'card') return <SkeletonCard height={height} className={className} />;
  if (variant === 'table') return <SkeletonTable className={className} />;
  return <SkeletonText width={width} height={height} className={className} />;
}
