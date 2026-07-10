import { useOnboarding } from '../../../context/OnboardingContext';
import { INDIAN_STATES } from '../../../config/businessTypeConfig';
import InputField from '../ui/InputField';

export default function BusinessInfoStep() {
  const { state, setField, goNext, goBack } = useOnboarding();
  const { data, errors } = state;

  const handleGstToggle = (isRegistered) => {
    setField('gstRegistered', isRegistered);
    if (!isRegistered) setField('gstin', '');
  };

  return (
    <div className="ob-info">
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">Tell us about your business</h2>
        <p className="ob-step-header__desc">This helps us personalize your dashboard and reports.</p>
      </div>

      <div className="ob-info__form">
        <div className="ob-info__row">
          <InputField
            label="Business Name"
            name="businessName"
            value={data.businessName}
            onChange={setField}
            placeholder="e.g. Sharma General Store"
            error={errors.businessName}
            valid={!errors.businessName && data.businessName.trim().length > 0}
            required
            autoFocus
          />
          <InputField
            label="Owner Name"
            name="ownerName"
            value={data.ownerName}
            onChange={setField}
            placeholder="e.g. Rajesh Sharma"
            error={errors.ownerName}
            valid={!errors.ownerName && data.ownerName.trim().length > 0}
            required
          />
        </div>

        <div className="ob-info__row">
          <InputField
            label="Phone Number"
            name="phone"
            type="tel"
            value={data.phone}
            onChange={setField}
            placeholder="e.g. 9876543210"
            helper="10-digit mobile number"
            error={errors.phone}
            valid={!errors.phone && data.phone.replace(/\D/g, '').length === 10}
            maxLength={10}
          />
          <div className="ob-field">
            <label className="ob-field__label" htmlFor="ob-state">
              State <span className="ob-field__req" aria-hidden="true">*</span>
            </label>
            <select
              id="ob-state"
              className={`ob-field__input ob-field__select ${errors.state ? 'ob-field__input--error' : ''}`}
              value={data.state}
              onChange={(e) => setField('state', e.target.value)}
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {errors.state && <p className="ob-field__error" role="alert">{errors.state}</p>}
          </div>
        </div>

        <div className="ob-info__row ob-info__row--single">
          <InputField
            label="City"
            name="city"
            value={data.city}
            onChange={setField}
            placeholder="e.g. Ahmedabad"
          />
        </div>

        {/* GST Toggle */}
        <div className="ob-info__gst">
          <span className="ob-info__gst-label">Are you GST registered?</span>
          <div className="ob-info__gst-options">
            <button
              type="button"
              className={`ob-info__gst-btn ${data.gstRegistered ? 'ob-info__gst-btn--active' : ''}`}
              onClick={() => handleGstToggle(true)}
            >
              Yes
            </button>
            <button
              type="button"
              className={`ob-info__gst-btn ${!data.gstRegistered ? 'ob-info__gst-btn--active' : ''}`}
              onClick={() => handleGstToggle(false)}
            >
              No
            </button>
          </div>
        </div>

        {data.gstRegistered && (
          <div className="ob-info__gst-field">
            <InputField
              label="GSTIN"
              name="gstin"
              value={data.gstin}
              onChange={(name, val) => setField(name, val.toUpperCase())}
              placeholder="e.g. 24ABCDE1234F1Z5"
              helper="15-character GST Identification Number"
              error={errors.gstin}
              valid={!errors.gstin && data.gstin.length === 15}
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
          Back
        </button>
        <button className="ob-btn ob-btn--primary" onClick={goNext}>
          Continue
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
