import { useOnboarding } from '../../../context/OnboardingContext';
import { ONBOARDING_STEPS } from '../../../config/businessTypeConfig';

export default function Stepper() {
  const { state, goToStep } = useOnboarding();
  const { currentStep } = state;

  return (
    <nav className="ob-stepper" aria-label="Onboarding progress">
      <div className="ob-stepper__track">
        <div
          className="ob-stepper__fill"
          style={{ width: `${(currentStep / (ONBOARDING_STEPS.length - 1)) * 100}%` }}
        />
      </div>
      <div className="ob-stepper__steps">
        {ONBOARDING_STEPS.map((step, i) => {
          const isCompleted = i < currentStep;
          const isCurrent = i === currentStep;
          let cls = 'ob-stepper__step';
          if (isCompleted) cls += ' ob-stepper__step--done';
          if (isCurrent) cls += ' ob-stepper__step--active';

          return (
            <button
              key={step.id}
              className={cls}
              onClick={() => goToStep(i)}
              disabled={i > currentStep}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Step ${i + 1}: ${step.label}`}
            >
              <span className="ob-stepper__dot">
                {isCompleted ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3 7.5L5.5 10L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <span className="ob-stepper__num">{i + 1}</span>
                )}
              </span>
              <span className="ob-stepper__label">{step.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
