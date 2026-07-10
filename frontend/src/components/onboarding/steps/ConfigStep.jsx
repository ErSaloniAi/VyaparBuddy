import { useOnboarding } from '../../../context/OnboardingContext';
import { getBusinessType } from '../../../config/businessTypeConfig';
import ToggleCard from '../ui/ToggleCard';

export default function ConfigStep() {
  const { state, setConfigAnswer, goNext, goBack } = useOnboarding();
  const type = getBusinessType(state.data.businessType);

  if (!type) return null;

  return (
    <div className="ob-config">
      <div className="ob-step-header">
        <div className="ob-step-header__badge">
          <span>{type.icon}</span>
          <span>{type.name}</span>
        </div>
        <h2 className="ob-step-header__title">Quick setup for your {type.name.toLowerCase()}</h2>
        <p className="ob-step-header__desc">Toggle the features you use. You can change these anytime in Settings.</p>
      </div>

      <div className="ob-config__list">
        {type.configQuestions.map((q, i) => (
          <div
            key={q.id}
            className="ob-config__item"
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <ToggleCard
              icon={q.icon}
              question={q.question}
              checked={state.data.config[q.id] ?? q.default}
              onChange={(val) => setConfigAnswer(q.id, val)}
            />
          </div>
        ))}
      </div>

      <div className="ob-config__note">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
          <path d="M7 6V10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="7" cy="4.2" r="0.7" fill="currentColor" />
        </svg>
        <span>You can always adjust these later from Settings → Modules</span>
      </div>

      <div className="ob-nav">
        <button className="ob-btn ob-btn--ghost" onClick={goBack}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
        <button className="ob-btn ob-btn--primary" onClick={goNext}>
          Finish Setup
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
