import React from 'react';
import './Card.css';

/**
 * Standardized Reusable Card Component
 */
export default function Card({
  children,
  variant = 'default', // 'default' | 'glass' | 'interactive' | 'glowing'
  padding = 'md', // 'none' | 'sm' | 'md' | 'lg'
  header,
  footer,
  className = '',
  onClick,
  ...rest
}) {
  const isClickable = !!onClick || variant === 'interactive';

  return (
    <div
      className={`vb-card vb-card--${variant} vb-card--p-${padding} ${isClickable ? 'vb-card--clickable' : ''} ${className}`}
      onClick={onClick}
      {...rest}
    >
      {header && <div className="vb-card__header">{header}</div>}
      <div className="vb-card__body">{children}</div>
      {footer && <div className="vb-card__footer">{footer}</div>}
    </div>
  );
}
