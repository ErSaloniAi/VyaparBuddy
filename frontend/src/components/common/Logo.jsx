import React from 'react';
import logoImg from '../../assets/logo.png';
import './Logo.css';

/**
 * Reusable VyaparBuddy Logo Component using logo.png
 * @param {Object} props
 * @param {'sm' | 'md' | 'lg' | 'xl'} [props.size='md'] - Icon size (sm: 26px, md: 34px, lg: 44px, xl: 56px)
 * @param {'gradient' | 'light' | 'dark'} [props.variant='gradient'] - Color scheme
 * @param {boolean} [props.showText=true] - Whether to show the text label
 * @param {boolean} [props.clickable=false] - Enables hover/pointer effects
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
  const sizePx = size === 'sm' ? 26 : size === 'lg' ? 44 : size === 'xl' ? 56 : 34;

  const content = (
    <div className={`vb-logo vb-logo--${size} vb-logo--${variant} ${clickable ? 'vb-logo--clickable' : ''} ${className}`}>
      <div className="vb-logo__icon-box" style={{ width: sizePx, height: sizePx }}>
        <img
          src={logoImg}
          alt="VyaparBuddy Logo"
          className="vb-logo__img"
          style={{
            width: sizePx,
            height: sizePx,
            objectFit: 'contain'
          }}
        />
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
