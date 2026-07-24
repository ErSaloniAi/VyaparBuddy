import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../../context/OnboardingContext';
import { authService } from '../../../api/authService';

const getBenefits = (t) => [
  {
    icon: '📊',
    title: t('today.kpis.revenue', 'Revenue & Profit Insights'),
    desc: t('onboarding.welcome.subtitle', 'Smart tracking for your daily sales and margins.'),
  },
  {
    icon: '🤖',
    title: t('partner.title', 'AI Business Partner'),
    desc: t('partner.subtitle', 'Instant guidance in plain Gujarati, Hindi, or English.'),
  },
  {
    icon: '📈',
    title: t('reports.title', 'Automated Reports'),
    desc: t('reports.subtitle', 'Zero manual ledger calculations needed.'),
  },
];

export default function WelcomeStep() {
  const { t, i18n } = useTranslation();
  const { state, goNext } = useOnboarding();
  const currentLang = i18n.language || 'en';
  const benefits = getBenefits(t);

  const changeLang = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem('vyaparbuddy_language', code);
    window.dispatchEvent(new Event('vyaparbuddy_lang_changed'));
  };

  const handleSkipOnboarding = async () => {
    try {
      const user = authService.getStoredUser();
      const payload = {
        name: user?.business_name || 'My Business',
        owner_name: user?.full_name || 'Store Owner',
        state: 'Gujarat',
        city: '',
        business_type: 'other',
        gst_filing_freq: 'not_registered'
      };
      
      const token = localStorage.getItem('vyaparbuddy_access_token');
      if (token) {
        const { default: axios } = await import('axios');
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
        await axios.patch(`${API_BASE_URL}/auth/business/me/`, payload, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        });
      }

      // Save onboarding draft with completed: false so they can complete it later
      const draft = {
        currentStep: 0,
        completed: false,
        data: {
          businessName: user?.business_name || 'My Business',
          ownerName: user?.full_name || 'Store Owner',
          state: 'Gujarat',
          city: '',
          businessType: 'other',
        }
      };
      localStorage.setItem('vyaparbuddy_onboarding_draft', JSON.stringify(draft));
      localStorage.setItem('vyaparbuddy_setup_skipped', 'true');

      window.location.href = '/dashboard';
    } catch (err) {
      console.error(err);
      window.location.href = '/dashboard';
    }
  };

  return (
    <div className="ob-welcome">
      {/* Visible Instant Language Switcher Bar */}
      <div className="ob-welcome__lang-switcher" style={{
        display: 'flex',
        alignItems: 'center',
        justify: 'center',
        gap: '6px',
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '100px',
        padding: '4px 6px',
        marginBottom: '20px'
      }}>
        {[
          { code: 'en', label: 'English' },
          { code: 'hi', label: 'हिंदी' },
          { code: 'gu', label: 'ગુજરાતી' },
        ].map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => changeLang(l.code)}
            style={{
              padding: '6px 14px',
              borderRadius: '100px',
              fontSize: '12.5px',
              fontWeight: currentLang.startsWith(l.code) ? '700' : '500',
              background: currentLang.startsWith(l.code) ? '#8B5CF6' : 'transparent',
              color: currentLang.startsWith(l.code) ? '#FFF' : '#94A3B8',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="ob-welcome__logo">
        <div className="ob-welcome__logo-icon">
          <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
            <rect width="28" height="28" rx="8" fill="url(#ob-logo-grad)" />
            <path d="M8 14L12 10L16 14L20 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 18L12 14L16 18L20 14" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
            <defs>
              <linearGradient id="ob-logo-grad" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#8B5CF6" />
                <stop offset="1" stopColor="#06D6A0" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      <h1 className="ob-welcome__title">
        {t('onboarding.welcome.title', "Let's set up your business")}
      </h1>
      <p className="ob-welcome__subtitle">
        {t('onboarding.welcome.subtitle', 'Provide a few details about your store. We will use this to personalize your dashboard, profit calculations, and stock alerts.')}
      </p>

      <div className="ob-welcome__time">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4.5V8L10.5 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>{t('onboarding.welcome.time_estimate', 'Takes about 2 minutes')}</span>
      </div>

      <div className="ob-welcome__benefits">
        {benefits.map((b, i) => (
          <div
            className="ob-welcome__benefit"
            key={i}
            style={{ animationDelay: `${0.15 + i * 0.1}s` }}
          >
            <span className="ob-welcome__benefit-icon">{b.icon}</span>
            <div>
              <span className="ob-welcome__benefit-title">{b.title}</span>
              <span className="ob-welcome__benefit-desc">{b.desc}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="ob-welcome__actions" style={{ display: 'flex', gap: '12px', justifyContent: 'center', width: '100%', marginTop: '24px' }}>
        <button className="ob-btn ob-btn--primary ob-btn--lg" onClick={goNext}>
          {t('onboarding.welcome.start_btn', 'Get Started')}
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M4 9H14M14 9L9.5 4.5M14 9L9.5 13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button className="ob-btn ob-btn--ghost ob-btn--lg" onClick={handleSkipOnboarding} type="button">
          {t('onboarding.welcome.skip_btn', 'Skip for now')}
        </button>
      </div>
    </div>
  );
}
