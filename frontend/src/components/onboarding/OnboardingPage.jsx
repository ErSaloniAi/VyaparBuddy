import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { OnboardingProvider } from '../../context/OnboardingContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { authService } from '../../api/authService';
import Stepper from './ui/Stepper';
import WelcomeStep from './steps/WelcomeStep';
import BusinessInfoStep from './steps/BusinessInfoStep';
import BusinessTypeStep from './steps/BusinessTypeStep';
import ConfigStep from './steps/ConfigStep';
import ReadyStep from './steps/ReadyStep';
import './OnboardingPage.css';

const STEP_COMPONENTS = [WelcomeStep, BusinessInfoStep, BusinessTypeStep, ConfigStep, ReadyStep];

function OnboardingContent() {
  const { t } = useTranslation();
  const { state } = useOnboarding();
  const { currentStep, direction, autosaveStatus } = state;

  const StepComponent = STEP_COMPONENTS[currentStep];

  function getAiMessageForStep(stepIdx) {
    switch (stepIdx) {
      case 1:
        return t('onboarding.business_info.advisor_desc', "Let's capture your business name, contact number, and location. This maps the correct local invoices and tax codes.");
      case 2:
        return t('onboarding.business_type.advisor_desc', "What type of business do you run? Choosing a type customizes your dashboard widgets, product forms, and AI insights.");
      case 3:
        return t('onboarding.config.advisor_desc', "Do you have GST registration? Entering your GST details allows us to automate tax bookkeeping and invoice validation.");
      case 4:
        return t('onboarding.ready.advisor_desc', "Verify your setup parameters. When ready, continue to configure your products, cash drawers, and opening inventory.");
      default:
        return t('onboarding.welcome.advisor_intro', "I'm here to help you set up your store workspace in just a few minutes.");
    }
  }

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && currentStep > 0) {
        document.activeElement?.blur();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentStep]);

  return (
    <div className="ob-page">
      {/* Background effects */}
      <div className="ob-page__bg">
        <div className="ob-page__orb ob-page__orb--1" />
        <div className="ob-page__orb ob-page__orb--2" />
        <div className="ob-page__orb ob-page__orb--3" />
        <div className="ob-page__noise" />
      </div>

      <div className="ob-page__grid" style={{
        display: 'grid',
        gridTemplateColumns: currentStep > 0 ? '340px 1fr' : '1fr',
        gap: '32px',
        width: '100%',
        maxWidth: currentStep > 0 ? '1100px' : '640px',
        zIndex: 10,
        alignItems: 'start'
      }}>
        {currentStep > 0 && (
          <aside className="ob-page__sidebar" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px'
          }}>
            {/* Logo */}
            <div className="ob-logo-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <svg width="40" height="40" viewBox="0 0 28 28" fill="none" style={{ borderRadius: '8px', boxShadow: '0 4px 15px rgba(139, 92, 246, 0.2)' }}>
                <rect width="28" height="28" rx="8" fill="url(#ob-logo-grad-sidebar)" />
                <path d="M8 14L12 10L16 14L20 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 18L12 14L16 18L20 14" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
                <defs>
                  <linearGradient id="ob-logo-grad-sidebar" x1="0" y1="0" x2="28" y2="28">
                    <stop stopColor="#8B5CF6" />
                    <stop offset="1" stopColor="#06D6A0" />
                  </linearGradient>
                </defs>
              </svg>
              <div>
                <span style={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', color: '#8B5CF6', letterSpacing: '0.5px' }}>{t('common.manage', 'Business Setup')}</span>
                <h1 style={{ fontSize: '18px', fontWeight: '800', color: 'white', margin: 0 }}>VyaparBuddy</h1>
              </div>
            </div>

            {/* AI Advisor Chat Bubble */}
            <div className="ob-ai-advisor-card" style={{
              background: 'rgba(22, 24, 33, 0.45)',
              border: '1px solid rgba(255,255,255,0.06)',
              backdropFilter: 'blur(20px)',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
            }}>
              <div className="ob-ai-header" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                paddingBottom: '10px'
              }}>
                <div className="ob-ai-orb" style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#8B5CF6',
                  boxShadow: '0 0 8px #8B5CF6'
                }} />
                <div>
                  <strong style={{ fontSize: '13px', color: 'white', display: 'block' }}>{t('onboarding.welcome.advisor_title', 'VyaparPartner Onboarding')}</strong>
                  <span style={{ fontSize: '10px', color: '#94A3B8' }}>{t('landing.nav.ai_assistant', 'AI Assistant')}</span>
                </div>
              </div>
              <div className="ob-ai-chat-bubble" style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.04)',
                padding: '12px 16px',
                borderRadius: '12px',
                borderTopLeftRadius: '2px'
              }}>
                <p style={{ fontSize: '12.5px', lineHeight: '1.6', color: '#cbd5e1', margin: 0 }}>
                  {getAiMessageForStep(currentStep)}
                </p>
              </div>
            </div>

            {/* Stepper progress */}
            <div className="ob-stepper-box" style={{
              background: 'rgba(22, 24, 33, 0.45)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '12px',
              padding: '20px',
              backdropFilter: 'blur(20px)'
            }}>
              <Stepper />
            </div>
          </aside>
        )}

        <div className="ob-page__content" style={{ width: '100%', maxWidth: '100%', position: 'relative' }}>
          {/* Autosave indicator */}
          {autosaveStatus === 'saved' && currentStep > 0 && (
            <div className="ob-page__autosave" style={{ position: 'absolute', top: '-30px', right: '10px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#06D6A0' }}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6.5L4.5 9L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t('common.saving', 'Draft saved')}
            </div>
          )}

          {/* Step Container with animation */}
          <div
            className="ob-page__step"
            key={currentStep}
            style={{
              animation: `ob-slide-${direction > 0 ? 'in-right' : 'in-left'} 0.4s cubic-bezier(0.22, 1, 0.36, 1) both`,
              width: '100%',
              background: 'rgba(22, 24, 33, 0.45)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: '16px',
              padding: '32px',
              backdropFilter: 'blur(24px)',
              boxShadow: '0 15px 45px -15px rgba(0,0,0,0.5)'
            }}
          >
            <StepComponent />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  const user = authService.getStoredUser();

  return (
    <OnboardingProvider prefilledData={user}>
      <OnboardingContent />
    </OnboardingProvider>
  );
}
