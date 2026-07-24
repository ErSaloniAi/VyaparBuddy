import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../../context/OnboardingContext';
import { getBusinessType } from '../../../config/businessTypeConfig';
import ToggleCard from '../ui/ToggleCard';

export default function ConfigStep() {
  const { t } = useTranslation();
  const { state, setConfigAnswer, goNext, goBack } = useOnboarding();
  const type = getBusinessType(state.data.businessType);

  if (!type) return null;

  return (
    <div className="ob-config">
      <div className="ob-step-header">
        <div className="ob-step-header__badge">
          <span>{type.icon}</span>
          <span>{t(`onboarding.business_type.types.${type.id}`, type.name)}</span>
        </div>
        <h2 className="ob-step-header__title">
          {t('onboarding.config.title', 'Configure your features')}
        </h2>
        <p className="ob-step-header__desc">
          {t('onboarding.config.subtitle', 'Customize VyaparBuddy based on your exact business needs.')}
        </p>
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
              question={t(`onboarding.config.questions.${q.id}`, q.question)}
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
        <span>{t('onboarding.config.note', 'You can always adjust these later from Settings')}</span>
      </div>

      <div className="ob-nav">
        <button className="ob-btn ob-btn--ghost" onClick={goBack}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('common.back')}
        </button>
        <button className="ob-btn ob-btn--primary" onClick={goNext}>
          {t('onboarding.ready.finish_btn', 'Finish Setup')}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
