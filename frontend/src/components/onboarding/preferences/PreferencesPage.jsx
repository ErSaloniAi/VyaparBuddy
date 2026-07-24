import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FinancialSetupStep from './steps/FinancialSetupStep';
import AiPrefsStep from './steps/AiPrefsStep';
import NotificationPrefsStep from './steps/NotificationPrefsStep';

import './PreferencesPage.css';

export default function PreferencesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);

  const STEPS = [
    { id: 'financials', label: t('settings.tabs.financials', 'Financial Setup') },
    { id: 'ai_prefs', label: t('settings.tabs.ai', 'AI Preferences') },
    { id: 'notifications', label: t('today.timeline.notifications', 'Notifications') },
  ];

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinish = () => {
    navigate('/onboarding/complete', { replace: true });
  };

  return (
    <div className="ob-page ob-pref-page">
      {/* Background orbs */}
      <div className="ob-page__bg">
        <div className="ob-page__orb ob-page__orb--1" />
        <div className="ob-page__orb ob-page__orb--2" />
        <div className="ob-page__noise" />
      </div>

      <div className="ob-page__content ob-pref-content">
        {/* Progress Stepper for Preferences */}
        <div className="ob-pref-stepper">
          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentStep;
            const isActive = idx === currentStep;
            let cls = 'ob-pref-stepper-item';
            if (isCompleted) cls += ' ob-pref-stepper-item--completed';
            if (isActive) cls += ' ob-pref-stepper-item--active';

            return (
              <React.Fragment key={step.id}>
                <div className={cls}>
                  <div className="ob-pref-stepper-dot">
                    {isCompleted ? (
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6L4.5 8.5L10 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span className="ob-pref-stepper-label">{step.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`ob-pref-stepper-line ${isCompleted ? 'ob-pref-stepper-line--completed' : ''}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="ob-pref-step-container">
          {currentStep === 0 && <FinancialSetupStep onNext={handleNext} />}
          {currentStep === 1 && <AiPrefsStep onBack={handleBack} onNext={handleNext} />}
          {currentStep === 2 && <NotificationPrefsStep onBack={handleBack} onFinish={handleFinish} />}
        </div>
      </div>
    </div>
  );
}
