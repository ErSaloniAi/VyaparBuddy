import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../api/authService';
import logoImg from '../assets/logo.png';
import './AuthPage.css';

function RegisterPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    business_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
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

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await authService.register({
        full_name: form.full_name.trim(),
        business_name: form.business_name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirm_password: form.confirm_password,
      });
      navigate('/verify-email', { replace: true });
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
          <h1>{t('auth.register.title')}</h1>
          <p>{t('auth.register.subtitle')}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <div className="auth-field">
            <label htmlFor="full_name">{t('auth.register.name_label')}</label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              autoComplete="name"
              value={form.full_name}
              onChange={updateField}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="business_name">{t('auth.register.biz_label')}</label>
            <input
              id="business_name"
              name="business_name"
              type="text"
              autoComplete="organization"
              value={form.business_name}
              onChange={updateField}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="email">{t('auth.register.email_label')}</label>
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
            <label htmlFor="password">{t('auth.register.password_label')}</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={form.password}
              onChange={updateField}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirm_password">{t('auth.register.confirm_password_label')}</label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={form.confirm_password}
              onChange={updateField}
              required
            />
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? t('common.saving') : t('auth.register.submit_btn')}
          </button>
        </form>

        <p className="auth-switch">
          {t('auth.register.have_account')} <Link to="/login">{t('auth.register.login_link')}</Link>
        </p>
      </section>
    </div>
  );
}

export default RegisterPage;
