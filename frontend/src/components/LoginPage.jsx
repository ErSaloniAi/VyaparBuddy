import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../api/authService';
import { setupStatusService } from '../services/setupStatusService';
import logoImg from '../assets/logo.png';
import './AuthPage.css';

function LoginPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const user = await authService.login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      // Check if onboarding draft exists (incomplete onboarding)
      const status = setupStatusService.getSetupStatus();
      if (status.setupCompleted) {
        navigate('/dashboard', { replace: true });
      } else if (!status.businessInfoCompleted) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Absolute language switcher at top right of Auth page */}
      <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px' }}>
        {['en', 'hi', 'gu'].map((lng) => {
          const isSelected = i18n.language === lng;
          return (
            <button
              key={lng}
              type="button"
              className={`ob-btn ${isSelected ? 'ob-btn--primary' : 'ob-btn--ghost'}`}
              style={{ padding: '4px 10px', fontSize: '11px', minWidth: 'auto' }}
              onClick={() => {
                i18n.changeLanguage(lng);
                localStorage.setItem('vyaparbuddy_language', lng);
                window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
              }}
            >
              {lng === 'en' ? 'English' : lng === 'hi' ? 'हिंदी' : 'ગુજરાતી'}
            </button>
          );
        })}
      </div>

      <section className="auth-panel">
        <Link to="/" className="auth-brand" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src={logoImg} alt="VyaparBuddy Logo" style={{ width: '36px', height: '36px', borderRadius: '6px' }} />
          <span>VyaparBuddy</span>
        </Link>

        <div className="auth-heading">
          <h1>{t('auth.login.title')}</h1>
          <p>{t('auth.login.subtitle')}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <div className="auth-field">
            <label htmlFor="email">{t('auth.login.email_label')}</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={updateField}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">{t('auth.login.password_label')}</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={updateField}
              required
            />
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? t('common.saving') : t('auth.login.submit_btn')}
          </button>
        </form>

        <p className="auth-switch">
          {t('auth.login.no_account')} <Link to="/register">{t('auth.login.register_link')}</Link>
        </p>
      </section>
    </div>
  );
}

export default LoginPage;
