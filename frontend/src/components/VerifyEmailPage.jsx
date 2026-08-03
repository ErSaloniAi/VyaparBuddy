import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../api/authService';
import { setupStatusService } from '../services/setupStatusService';
import logoImg from '../assets/logo.png';
import './AuthPage.css';

export default function VerifyEmailPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const storedUser = authService.getStoredUser();
    if (!storedUser) {
      navigate('/login', { replace: true });
    } else {
      setUser(storedUser);
    }
  }, [navigate]);

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      setSuccess(true);
      setTimeout(() => {
        const status = setupStatusService.getSetupStatus();
        if (status.setupCompleted) {
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/onboarding', { replace: true });
        }
      }, 1200);
    }, 2000);
  };

  return (
    <div className="auth-page">
      {/* Absolute language switcher at top right of Auth page */}
      <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px', zIndex: 10 }}>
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

      <div className="auth-page__bg">
        <div className="auth-page__orb auth-page__orb--1" />
        <div className="auth-page__orb auth-page__orb--2" />
        <div className="auth-page__noise" />
      </div>

      <section className="auth-panel" style={{ maxWidth: '480px', backdropFilter: 'blur(20px)' }}>
        <Link to="/" className="auth-brand" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src={logoImg} alt="VyaparBuddy Logo" style={{ width: '36px', height: '36px', borderRadius: '6px' }} />
          <span>VyaparBuddy</span>
        </Link>

        <div className="auth-heading" style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>✉️</div>
          <h1>{t('auth.verify.title', 'Verify Your Email')}</h1>
          <p style={{ marginTop: '8px' }}>
            {t('auth.verify.subtitle', 'We sent a verification link to')} <strong style={{ color: 'var(--primary)' }}>{user?.email || 'your email'}</strong>.
          </p>
        </div>

        <div className="auth-form" style={{ gap: '16px' }}>
          {success ? (
            <div className="auth-success" style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid var(--success)',
              color: 'var(--success)',
              padding: '12px',
              borderRadius: '8px',
              textAlign: 'center',
              fontWeight: 600
            }}>
              ✓ {t('auth.verify.success_msg', 'Email Verified Successfully! Redirecting...')}
            </div>
          ) : (
            <>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: '1.6' }}>
                {t('auth.verify.instruction', 'Please check your inbox and click the verification link, or simulate completing this step below to initialize your business workspace.')}
              </p>

              <button
                className="auth-submit"
                onClick={handleVerify}
                disabled={verifying}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, var(--primary), #10b981)',
                  border: 'none',
                  marginTop: '12px'
                }}
              >
                {verifying ? (
                  <>
                    <span className="spinner" style={{
                      width: '18px',
                      height: '18px',
                      border: '2px solid white',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite'
                    }} />
                    {t('common.saving')}
                  </>
                ) : (
                  t('auth.verify.submit_btn', 'I have verified my email')
                )}
              </button>

              <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <p style={{ marginBottom: '8px', fontWeight: 600 }}>{t('auth.verify.no_email', "Didn't receive the email?")}</p>
                <ul style={{ paddingLeft: '20px', margin: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <li>{t('auth.verify.tip_spam', 'Check your spam or junk folder.')}</li>
                  <li>{t('auth.verify.tip_correct', 'Verify that your email address is correct.')}</li>
                  <li>
                    <button
                      onClick={() => alert('Verification email resent!')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        padding: 0,
                        font: 'inherit',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      {t('auth.verify.resend_link', 'Resend verification link')}
                    </button>
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>
      </section>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
