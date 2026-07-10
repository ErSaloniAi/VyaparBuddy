import { useEffect } from 'react';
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
  const { state } = useOnboarding();
  const { currentStep, direction, autosaveStatus } = state;

  const StepComponent = STEP_COMPONENTS[currentStep];

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && currentStep > 0) {
        // Don't auto-navigate on escape, just blur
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

      <div className="ob-page__content">
        {/* Stepper - hidden on welcome step */}
        {currentStep > 0 && (
          <div className="ob-page__stepper">
            <Stepper />
          </div>
        )}

        {/* Autosave indicator */}
        {autosaveStatus === 'saved' && currentStep > 0 && (
          <div className="ob-page__autosave">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6.5L4.5 9L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Draft saved
          </div>
        )}

        {/* Step Container with animation */}
        <div
          className="ob-page__step"
          key={currentStep}
          style={{
            animation: `ob-slide-${direction > 0 ? 'in-right' : 'in-left'} 0.4s cubic-bezier(0.22, 1, 0.36, 1) both`,
          }}
        >
          <StepComponent />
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
