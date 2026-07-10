import { useOnboarding } from '../../../context/OnboardingContext';

const benefits = [
  {
    icon: '📊',
    title: 'Personalized Dashboard',
    desc: 'Widgets and insights tailored to your business type',
  },
  {
    icon: '🤖',
    title: 'AI-Powered Insights',
    desc: 'Smart recommendations based on your real data',
  },
  {
    icon: '📈',
    title: 'Auto-Generated Reports',
    desc: 'Daily, weekly & monthly reports — zero effort',
  },
];

export default function WelcomeStep() {
  const { state, goNext } = useOnboarding();
  const name = state.data.ownerName?.split(' ')[0] || '';

  return (
    <div className="ob-welcome">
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
        {name ? (
          <>Welcome, <span className="ob-welcome__name">{name}</span>!</>
        ) : (
          'Welcome to VyaparBuddy!'
        )}
      </h1>
      <p className="ob-welcome__subtitle">
        Let's personalize your workspace in just a few minutes.
      </p>

      <div className="ob-welcome__time">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4.5V8L10.5 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>Takes about 2 minutes</span>
      </div>

      <div className="ob-welcome__benefits">
        {benefits.map((b, i) => (
          <div
            className="ob-welcome__benefit"
            key={b.title}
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

      <button className="ob-btn ob-btn--primary ob-btn--lg" onClick={goNext}>
        Let's Get Started
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M4 9H14M14 9L9.5 4.5M14 9L9.5 13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
