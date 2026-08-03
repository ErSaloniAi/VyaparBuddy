import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../api/authService';
import { setupStatusService } from '../services/setupStatusService';
import Logo from './common/Logo';
import Input from './common/Input';
import Button from './common/Button';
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
      setupStatusService.resetSetupProgress();
      navigate('/verify-email', { replace: true });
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
          <h1>{t('auth.register.title')}</h1>
          <p>{t('auth.register.subtitle')}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <Input
            label={t('auth.register.name_label')}
            id="full_name"
            name="full_name"
            type="text"
            autoComplete="name"
            value={form.full_name}
            onChange={updateField}
            placeholder="Rahul Sharma"
          />

          <Input
            label={t('auth.register.biz_label')}
            id="business_name"
            name="business_name"
            type="text"
            autoComplete="organization"
            value={form.business_name}
            onChange={updateField}
            placeholder="Sharma General Store"
          />

          <Input
            label={t('auth.register.email_label')}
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
            label={t('auth.register.password_label')}
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            value={form.password}
            onChange={updateField}
            required
            placeholder="Minimum 10 characters"
          />

          <Input
            label={t('auth.register.confirm_password_label')}
            id="confirm_password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            value={form.confirm_password}
            onChange={updateField}
            required
            placeholder="Re-enter password"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={loading}
          >
            {t('auth.register.submit_btn')}
          </Button>
        </form>

        <p className="auth-switch">
          {t('auth.register.have_account')} <Link to="/login">{t('auth.register.login_link')}</Link>
        </p>
      </section>
    </div>
  );
}

export default RegisterPage;
