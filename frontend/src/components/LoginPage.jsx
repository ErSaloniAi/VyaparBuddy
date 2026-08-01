import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../api/authService';
import { setupStatusService } from '../services/setupStatusService';
import Logo from './common/Logo';
import Input from './common/Input';
import Button from './common/Button';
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
      await authService.login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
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
      {/* Absolute language switcher at top right */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '8px', zIndex: 10 }}>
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
              }}
            >
              {lng === 'en' ? 'English' : lng === 'hi' ? 'हिंदी' : 'ગુજરાતી'}
            </Button>
          );
        })}
      </div>

      <section className="auth-panel animate-scale-in">
        <div className="auth-brand-wrapper" style={{ marginBottom: '24px' }}>
          <Logo size="lg" clickable href="/" />
        </div>

        <div className="auth-heading">
          <h1>{t('auth.login.title')}</h1>
          <p>{t('auth.login.subtitle')}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <Input
            label={t('auth.login.email_label')}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={updateField}
            required
            placeholder="owner@example.com"
          />

          <Input
            label={t('auth.login.password_label')}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={updateField}
            required
            placeholder="••••••••"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={loading}
          >
            {t('auth.login.submit_btn')}
          </Button>
        </form>

        <p className="auth-switch">
          {t('auth.login.no_account')} <Link to="/register">{t('auth.login.register_link')}</Link>
        </p>
      </section>
    </div>
  );
}

export default LoginPage;
