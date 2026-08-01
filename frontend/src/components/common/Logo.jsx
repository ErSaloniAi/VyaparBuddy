import React from 'react';
import './Logo.css';

/**
 * Reusable VyaparBuddy Logo Component
 * @param {Object} props
 * @param {'sm' | 'md' | 'lg' | 'xl'} [props.size='md'] - Icon size (sm: 24px, md: 32px, lg: 40px, xl: 52px)
 * @param {'gradient' | 'light' | 'dark'} [props.variant='gradient'] - Color scheme
 * @param {boolean} [props.showText=true] - Whether to show the text label
 * @param {boolean} [props.clickable=true] - Enables hover/pointer effects
 * @param {string} [props.href] - Optional link destination
 * @param {Function} [props.onClick] - Optional click handler
 * @param {string} [props.className=''] - Additional CSS classes
 */
export default function Logo({
  size = 'md',
  variant = 'gradient',
  showText = true,
  clickable = false,
  href,
  onClick,
  className = '',
}) {
  const sizePx = size === 'sm' ? 26 : size === 'lg' ? 40 : size === 'xl' ? 52 : 32;

  const content = (
    <div className={`vb-logo vb-logo--${size} vb-logo--${variant} ${clickable ? 'vb-logo--clickable' : ''} ${className}`}>
      <div className="vb-logo__icon-box" style={{ width: sizePx, height: sizePx }}>
        <svg width={sizePx} height={sizePx} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="32" height="32" rx="9" fill={`url(#vb-logo-grad-${variant})`} />
          {/* Main Chart/Growth line */}
          <path
            d="M9 17.5L14.5 12L19.5 17L24 11.5"
            stroke="white"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle lower echo path */}
          <path
            d="M9 22L14.5 16.5L19.5 21.5L24 16"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.45"
          />
          <defs>
            {variant === 'gradient' && (
              <linearGradient id={`vb-logo-grad-${variant}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FF6B35" />
                <stop offset="1" stopColor="#F59E0B" />
              </linearGradient>
            )}
            {variant === 'light' && (
              <linearGradient id={`vb-logo-grad-${variant}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffffff" />
                <stop offset="1" stopColor="#e2e8f0" />
              </linearGradient>
            )}
            {variant === 'dark' && (
              <linearGradient id={`vb-logo-grad-${variant}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#1E293B" />
                <stop offset="1" stopColor="#0F172A" />
              </linearGradient>
            )}
          </defs>
        </svg>
      </div>

      {showText && (
        <span className="vb-logo__text">
          Vyapar<span className="vb-logo__accent">Buddy</span>
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <a href={href} onClick={onClick} className="vb-logo-link">
        {content}
      </a>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="vb-logo-button">
        {content}
      </button>
    );
  }

  return content;
}
