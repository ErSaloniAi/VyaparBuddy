import React, { useState } from 'react';
import { preferencesService } from '../../../../services/preferencesService';

const HELP_AREAS = [
  { id: 'sales', label: 'Sales Growth', icon: '📈', desc: 'Predict customer demand & top products' },
  { id: 'inventory', label: 'Inventory Control', icon: '📦', desc: 'Alert low stock & identify dead inventory' },
  { id: 'expenses', label: 'Expense Optimization', icon: '💸', desc: 'Spot spending leaks & cost savings' },
  { id: 'customers', label: 'Customer Retention', icon: '👥', desc: 'Find loyal buyers & credit defaults' },
  { id: 'cash_flow', label: 'Cash Flow Forecasts', icon: '💵', desc: 'Forecast daily balances & requirements' },
  { id: 'marketing', label: 'Marketing Insights', icon: '📣', desc: 'Generate seasonal deals & coupon codes' },
];

const LANGUAGES = ['English', 'Hindi', 'Gujarati'];
const REPORT_FREQ = ['Daily', 'Weekly', 'Monthly', 'Never'];

export default function AiPrefsStep({ onBack, onNext }) {
  const initialData = preferencesService.getAiPrefs();

  // Local state for options
  const [selectedAreas, setSelectedAreas] = useState(initialData.helpAreas || []);
  const [language, setLanguage] = useState(initialData.reportLanguage || 'English');
  const [frequency, setFrequency] = useState(initialData.reportFrequency || 'Weekly');
  const [invAlerts, setInvAlerts] = useState(initialData.inventoryAlerts !== false);
  const [payReminders, setPayReminders] = useState(initialData.paymentReminders !== false);

  const toggleArea = (areaId) => {
    setSelectedAreas((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      helpAreas: selectedAreas,
      reportLanguage: language,
      reportFrequency: frequency,
      inventoryAlerts: invAlerts,
      paymentReminders: payReminders,
    };
    preferencesService.saveAiPrefs(payload);
    onNext();
  };

  return (
    <form className="ob-pref-step animate-fade-in" onSubmit={handleSubmit}>
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">AI Assistant Preferences</h2>
        <p className="ob-step-header__desc">
          Customize how the future VyaparBuddy AI assistant will assist you with reporting and alerts.
        </p>
      </div>

      <div className="ob-pref-sections">
        {/* Help Areas Multi-select */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">🎯 Which business areas need the most help?</h3>
          <div className="ob-pref-help-grid">
            {HELP_AREAS.map((area) => {
              const isSelected = selectedAreas.includes(area.id);
              return (
                <button
                  key={area.id}
                  type="button"
                  className={`ob-pref-help-card ${isSelected ? 'ob-pref-help-card--active' : ''}`}
                  onClick={() => toggleArea(area.id)}
                  aria-pressed={isSelected}
                >
                  <span className="ob-pref-help-card__icon">{area.icon}</span>
                  <div className="ob-pref-help-card__body">
                    <span className="ob-pref-help-card__title">{area.label}</span>
                    <span className="ob-pref-help-card__desc">{area.desc}</span>
                  </div>
                  <span className="ob-pref-help-card__checkbox">
                    {isSelected && (
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6L4.5 8.5L10 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Report Language Radio selection */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">🌐 Preferred Report Language</h3>
          <div className="ob-pref-radio-group">
            {LANGUAGES.map((lang) => {
              const isSelected = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  className={`ob-pref-radio ${isSelected ? 'ob-pref-radio--active' : ''}`}
                  onClick={() => setLanguage(lang)}
                >
                  <span className="ob-pref-radio__dot" />
                  <span>{lang}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Report Frequency Selector */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">📊 Receive AI Insights Reports</h3>
          <div className="ob-pref-radio-group">
            {REPORT_FREQ.map((freq) => {
              const isSelected = frequency === freq;
              return (
                <button
                  key={freq}
                  type="button"
                  className={`ob-pref-radio ${isSelected ? 'ob-pref-radio--active' : ''}`}
                  onClick={() => setFrequency(freq)}
                >
                  <span className="ob-pref-radio__dot" />
                  <span>{freq}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">🔔 Smart Reminders</h3>
          <div className="ob-pref-toggles">
            <div className="ob-pref-toggle-row">
              <div className="ob-pref-toggle-info">
                <span className="ob-pref-toggle-title">Receive Inventory Alerts</span>
                <span className="ob-pref-toggle-desc">Get notified when products drop below safety stock levels.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={invAlerts}
                className={`ob-pref-switch ${invAlerts ? 'ob-pref-switch--active' : ''}`}
                onClick={() => setInvAlerts(!invAlerts)}
              >
                <span className="ob-pref-switch__track">
                  <span className="ob-pref-switch__thumb" />
                </span>
              </button>
            </div>

            <div className="ob-pref-toggle-row">
              <div className="ob-pref-toggle-info">
                <span className="ob-pref-toggle-title">Receive Payment Reminders</span>
                <span className="ob-pref-toggle-desc">Alerts for overdue credit bills from customers.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={payReminders}
                className={`ob-pref-switch ${payReminders ? 'ob-pref-switch--active' : ''}`}
                onClick={() => setPayReminders(!payReminders)}
              >
                <span className="ob-pref-switch__track">
                  <span className="ob-pref-switch__thumb" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="ob-nav ob-pref-nav">
        <button type="button" className="ob-btn ob-btn--ghost" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
        <button type="submit" className="ob-btn ob-btn--primary">
          Continue
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </form>
  );
}
