import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import './Navbar.css';

function Navbar({ onLogin, onRegister }) {
  const { t, i18n } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: t('landing.nav.features'), href: '#features' },
    { label: t('landing.nav.how_it_works'), href: '#how-it-works' },
    { label: t('landing.nav.reports'), href: '#reports' },
    { label: t('landing.nav.ai_assistant'), href: '#ai-assistant' },
  ];

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`} id="navbar">
      <div className="navbar__inner container">
        <a href="#" className="navbar__logo" id="logo">
          <div className="navbar__logo-icon">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="8" fill="url(#logo-grad)" />
              <path d="M8 14L12 10L16 14L20 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8 18L12 14L16 18L20 14" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
              <defs>
                <linearGradient id="logo-grad" x1="0" y1="0" x2="28" y2="28">
                  <stop stopColor="#8B5CF6" />
                  <stop offset="1" stopColor="#06D6A0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="navbar__logo-text">
            Vyapar<span className="navbar__logo-accent">Buddy</span>
          </span>
        </a>

        <nav className={`navbar__nav ${mobileMenuOpen ? 'navbar__nav--open' : ''}`} id="main-nav">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="navbar__link"
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="navbar__actions">
          {/* Language selection pills */}
          <div style={{ display: 'flex', gap: '4px', marginRight: '8px' }}>
            {['en', 'hi', 'gu'].map((lng) => {
              const isSelected = i18n.language === lng;
              return (
                <button
                  key={lng}
                  type="button"
                  className={`ob-btn ${isSelected ? 'ob-btn--primary' : 'ob-btn--ghost'}`}
                  style={{ padding: '4px 8px', fontSize: '9px', minWidth: 'auto', height: '24px' }}
                  onClick={() => {
                    i18n.changeLanguage(lng);
                    localStorage.setItem('vyaparbuddy_language', lng);
                    window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
                  }}
                >
                  {lng === 'en' ? 'EN' : lng === 'hi' ? 'HI' : 'GU'}
                </button>
              );
            })}
          </div>

          <button onClick={onLogin} className="navbar__btn navbar__btn--ghost" id="login-btn">
            {t('landing.nav.login')}
          </button>
          <button onClick={onRegister} className="navbar__btn navbar__btn--primary" id="signup-btn">
            {t('landing.nav.get_started')}
          </button>
        </div>

        <button
          className={`navbar__hamburger ${mobileMenuOpen ? 'navbar__hamburger--open' : ''}`}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
          id="menu-toggle"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="navbar__mobile-menu">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="navbar__mobile-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <div className="navbar__mobile-actions">
            {/* Language Selector in Mobile Menu */}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
              {['en', 'hi', 'gu'].map((lng) => {
                const isSelected = i18n.language === lng;
                return (
                  <button
                    key={lng}
                    type="button"
                    className={`ob-btn ${isSelected ? 'ob-btn--primary' : 'ob-btn--ghost'}`}
                    style={{ padding: '6px 12px', fontSize: '11px', minWidth: 'auto' }}
                    onClick={() => {
                      i18n.changeLanguage(lng);
                      localStorage.setItem('vyaparbuddy_language', lng);
                      window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
                      setMobileMenuOpen(false);
                    }}
                  >
                    {lng === 'en' ? 'English' : lng === 'hi' ? 'हिंदी' : 'ગુજરાતી'}
                  </button>
                );
              })}
            </div>
            <button onClick={() => { onLogin(); setMobileMenuOpen(false); }} className="navbar__btn navbar__btn--ghost">{t('landing.nav.login')}</button>
            <button onClick={() => { onRegister(); setMobileMenuOpen(false); }} className="navbar__btn navbar__btn--primary">{t('landing.nav.get_started')}</button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
