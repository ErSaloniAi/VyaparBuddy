import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../../context/OnboardingContext';
import { INDIAN_STATES } from '../../../config/businessTypeConfig';
import InputField from '../ui/InputField';

export default function BusinessInfoStep() {
  const { t } = useTranslation();
  const { state, setField, goNext, goBack } = useOnboarding();
  const { data, errors } = state;

  const handleGstToggle = (isRegistered) => {
    setField('gstRegistered', isRegistered);
    if (!isRegistered) setField('gstin', '');
  };

  return (
    <div className="ob-info">
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">{t('onboarding.business_info.title')}</h2>
        <p className="ob-step-header__desc">{t('onboarding.business_info.subtitle')}</p>
      </div>

      <div className="ob-info__form">
        <div className="ob-info__row">
          <InputField
            label={t('onboarding.business_info.name_label')}
            name="businessName"
            value={data.businessName || ''}
            onChange={setField}
            placeholder={t('onboarding.business_info.name_placeholder')}
            error={errors.businessName}
            valid={!errors.businessName && (data.businessName || '').trim().length > 0}
            required
            autoFocus
          />
          <InputField
            label={t('onboarding.business_info.owner_label')}
            name="ownerName"
            value={data.ownerName || ''}
            onChange={setField}
            placeholder={t('onboarding.business_info.owner_placeholder')}
            error={errors.ownerName}
            valid={!errors.ownerName && (data.ownerName || '').trim().length > 0}
            required
          />
        </div>

        <div className="ob-info__row">
          <InputField
            label={t('onboarding.business_info.phone_label')}
            name="phone"
            type="tel"
            value={data.phone || ''}
            onChange={setField}
            placeholder={t('onboarding.business_info.phone_placeholder')}
            helper={t('onboarding.business_info.phone_helper')}
            error={errors.phone}
            valid={!errors.phone && (data.phone || '').replace(/\D/g, '').length === 10}
            maxLength={10}
          />
          <div className="ob-field">
            <label className="ob-field__label" htmlFor="ob-state">
              {t('onboarding.business_info.state_label')} <span className="ob-field__req" aria-hidden="true">*</span>
            </label>
            <select
              id="ob-state"
              className={`ob-field__input ob-field__select ${errors.state ? 'ob-field__input--error' : ''}`}
              value={data.state || ''}
              onChange={(e) => setField('state', e.target.value)}
            >
              <option value="">{t('onboarding.business_info.state_placeholder')}</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {errors.state && <p className="ob-field__error" role="alert">{errors.state}</p>}
          </div>
        </div>

        <div className="ob-info__row ob-info__row--single">
          <InputField
            label={t('onboarding.business_info.city_label')}
            name="city"
            value={data.city || ''}
            onChange={setField}
            placeholder={t('onboarding.business_info.city_placeholder')}
          />
        </div>

        {/* GST Toggle */}
        <div className="ob-info__gst">
          <span className="ob-info__gst-label">{t('onboarding.business_info.gst_registered')}</span>
          <div className="ob-info__gst-options">
            <button
              type="button"
              className={`ob-info__gst-btn ${data.gstRegistered ? 'ob-info__gst-btn--active' : ''}`}
              onClick={() => handleGstToggle(true)}
            >
              {t('common.yes', 'Yes')}
            </button>
            <button
              type="button"
              className={`ob-info__gst-btn ${!data.gstRegistered ? 'ob-info__gst-btn--active' : ''}`}
              onClick={() => handleGstToggle(false)}
            >
              {t('common.no', 'No')}
            </button>
          </div>
        </div>

        {data.gstRegistered && (
          <div className="ob-info__gst-field">
            <InputField
              label={t('onboarding.business_info.gstin_label')}
              name="gstin"
              value={data.gstin || ''}
              onChange={(name, val) => setField(name, val.toUpperCase())}
              placeholder={t('onboarding.business_info.gstin_placeholder')}
              helper={t('onboarding.business_info.gstin_helper')}
              error={errors.gstin}
              valid={!errors.gstin && (data.gstin || '').length === 15}
              maxLength={15}
              required
            />
          </div>
        )}
      </div>

      <div className="ob-nav">
        <button className="ob-btn ob-btn--ghost" onClick={goBack}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('common.back')}
        </button>
        <button className="ob-btn ob-btn--primary" onClick={goNext}>
          {t('common.continue')}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
