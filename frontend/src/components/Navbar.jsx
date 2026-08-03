import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Logo from './common/Logo';
import Button from './common/Button';
import './Navbar.css';

function Navbar({ onLogin, onRegister }) {
  const { t, i18n } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('features');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      // Detect active hash section on scroll
      const sections = ['features', 'how-it-works', 'reports', 'ai-assistant'];
      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 150 && rect.bottom >= 150) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = useMemo(() => [
    { label: t('landing.nav.features', 'Features'), href: '#features', id: 'features' },
    { label: t('landing.nav.how_it_works', 'How It Works'), href: '#how-it-works', id: 'how-it-works' },
    { label: t('landing.nav.reports', 'Reports'), href: '#reports', id: 'reports' },
    { label: t('landing.nav.ai_assistant', 'AI Assistant'), href: '#ai-assistant', id: 'ai-assistant' },
  ], [t, i18n.language]);

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`} id="navbar">
      <div className="navbar__inner container">
        <Logo size="md" clickable href="#" />

        <nav className={`navbar__nav ${mobileMenuOpen ? 'navbar__nav--open' : ''}`} id="main-nav">
          {navLinks.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`navbar__link ${isActive ? 'navbar__link--active' : ''}`}
                onClick={() => {
                  setActiveSection(link.id);
                  setMobileMenuOpen(false);
                }}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="navbar__actions">
          {/* Language Selection Pills */}
          <div className="navbar__lang-pills">
            {['en', 'hi', 'gu'].map((lng) => {
              const isSelected = (i18n.language || 'en').startsWith(lng);
              return (
                <button
                  key={lng}
                  type="button"
                  className={`navbar__lang-btn ${isSelected ? 'navbar__lang-btn--active' : ''}`}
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

          <Button variant="ghost" size="sm" onClick={onLogin} id="login-btn">
            {t('landing.nav.login', 'Login')}
          </Button>

          <Button variant="primary" size="sm" onClick={onRegister} id="signup-btn">
            {t('landing.nav.get_started', 'Get Started')}
          </Button>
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

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="navbar__mobile-menu animate-slide-down">
          <div className="navbar__mobile-links">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`navbar__mobile-link ${isActive ? 'navbar__mobile-link--active' : ''}`}
                  onClick={() => {
                    setActiveSection(link.id);
                    setMobileMenuOpen(false);
                  }}
                >
                  {link.label}
                </a>
              );
            })}
          </div>

          <div className="navbar__mobile-actions">
            <div className="navbar__mobile-lang">
              {['en', 'hi', 'gu'].map((lng) => {
                const isSelected = i18n.language === lng;
                return (
                  <Button
                    key={lng}
                    variant={isSelected ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => {
                      i18n.changeLanguage(lng);
                      localStorage.setItem('vyaparbuddy_language', lng);
                      window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
                      setMobileMenuOpen(false);
                    }}
                  >
                    {lng === 'en' ? 'English' : lng === 'hi' ? 'हिंदी' : 'ગુજરાતી'}
                  </Button>
                );
              })}
            </div>

            <div className="navbar__mobile-btns">
              <Button
                variant="ghost"
                fullWidth
                onClick={() => {
                  onLogin();
                  setMobileMenuOpen(false);
                }}
              >
                {t('landing.nav.login', 'Login')}
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={() => {
                  onRegister();
                  setMobileMenuOpen(false);
                }}
              >
                {t('landing.nav.get_started', 'Get Started')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
