import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../../context/OnboardingContext';
import { getBusinessType } from '../../../config/businessTypeConfig';
import { authService } from '../../../api/authService';

export default function ReadyStep() {
  const { t } = useTranslation();
  const { state, dispatch, goBack } = useOnboarding();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const type = getBusinessType(state.data.businessType);

  const handleLaunch = async () => {
    setSaving(true);
    setError('');

    try {
      const user = authService.getStoredUser();
      if (!user) throw new Error('Session expired. Please log in again.');

      // ── Persist business config to localStorage so setupStatusService can read it ──
      // Do NOT clear the draft here — SmartRouteGuard reads it to check businessInfoCompleted.
      // We only clear it after the ENTIRE onboarding flow is finished.
      const existingDraft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
      const updatedDraft = {
        ...existingDraft,
        currentStep: 4, // keep at ReadyStep so returning user lands correctly
        data: { ...(existingDraft.data || {}), ...state.data },
        savedAt: Date.now(),
      };
      localStorage.setItem('vyaparbuddy_onboarding_draft', JSON.stringify(updatedDraft));

      // ── Best-effort server sync (ignore failures — data is in localStorage) ──
      try {
        const { default: axios } = await import('axios');
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
        const token = localStorage.getItem('vyaparbuddy_access_token');
        if (token) {
          const payload = {
            name: state.data.businessName,
            owner_name: state.data.ownerName,
            phone: state.data.phone,
            state: state.data.state,
            city: state.data.city,
            gstin: state.data.gstin,
            gst_filing_freq: state.data.gstRegistered ? 'quarterly' : 'not_registered',
            business_type: state.data.businessType,
          };
          await axios.patch(`${API_BASE_URL}/auth/business/me/`, payload, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          });
        }
      } catch {
        // Backend sync failed — silently continue. Data is saved locally.
      }

      dispatch({ type: 'MARK_COMPLETED' });

      // Brief animation delay
      await new Promise((r) => setTimeout(r, 600));
      navigate('/onboarding/import', { replace: true });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setSaving(false);
    }
  };

  const modules = type?.enabledModules || [];

  return (
    <div className="ob-ready">
      {/* Animated checkmark */}
      <div className="ob-ready__check-wrap">
        <svg className="ob-ready__check" width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle className="ob-ready__circle" cx="40" cy="40" r="36" stroke="url(#ready-grad)" strokeWidth="3" />
          <path className="ob-ready__tick" d="M24 42L34 52L56 28" stroke="url(#ready-grad)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <defs>
            <linearGradient id="ready-grad" x1="0" y1="0" x2="80" y2="80">
              <stop stopColor="#8B5CF6" />
              <stop offset="1" stopColor="#06D6A0" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <h2 className="ob-ready__title">{t('onboarding.ready.title', 'Your workspace is ready!')}</h2>
      <p className="ob-ready__subtitle">
        {t('onboarding.ready.subtitle', "We've configured VyaparBuddy for your business.")}
      </p>

      {/* Summary */}
      <div className="ob-ready__summary">
        <div className="ob-ready__summary-card">
          <span className="ob-ready__summary-icon">{type?.icon || '🏢'}</span>
          <div>
            <span className="ob-ready__summary-label">{t('onboarding.business_info.name_label', 'Business')}</span>
            <span className="ob-ready__summary-value">{state.data.businessName}</span>
          </div>
        </div>
        <div className="ob-ready__summary-card">
          <span className="ob-ready__summary-icon">📍</span>
          <div>
            <span className="ob-ready__summary-label">{t('settings.profile.address', 'Location')}</span>
            <span className="ob-ready__summary-value">
              {[state.data.city, state.data.state].filter(Boolean).join(', ') || t('common.optional', 'Not set')}
            </span>
          </div>
        </div>
        <div className="ob-ready__summary-card">
          <span className="ob-ready__summary-icon">🧩</span>
          <div>
            <span className="ob-ready__summary-label">{t('common.manage', 'Active Modules')}</span>
            <span className="ob-ready__summary-value">{modules.length} {t('common.loading', 'enabled')}</span>
          </div>
        </div>
      </div>

      {error && <p className="ob-ready__error" role="alert">{error}</p>}

      <button
        className="ob-btn ob-btn--primary ob-btn--lg ob-ready__cta"
        onClick={handleLaunch}
        disabled={saving}
      >
        {saving ? (
          <>
            <span className="ob-btn__spinner" />
            {t('common.saving', 'Setting up...')}
          </>
        ) : (
          <>
            {t('common.continue')}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 9H14M14 9L9.5 4.5M14 9L9.5 13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </>
        )}
      </button>

      <button className="ob-btn ob-btn--ghost ob-ready__back" onClick={goBack} disabled={saving}>
        {t('common.back')}
      </button>
    </div>
  );
}
