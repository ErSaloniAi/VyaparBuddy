import React, { useState } from 'react';
import { preferencesService } from '../../../../services/preferencesService';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function NotificationPrefsStep({ onBack, onFinish }) {
  const initialData = preferencesService.getNotifications();

  // Local State
  const [emailNotifications, setEmailNotifications] = useState(initialData.emailNotifications);
  const [dailyReportTime, setDailyReportTime] = useState(initialData.dailyReportTime || '18:00');
  const [weeklyReportDay, setWeeklyReportDay] = useState(initialData.weeklyReportDay || 'Sunday');
  const [monthlyReportDate, setMonthlyReportDate] = useState(initialData.monthlyReportDate || '1');
  const [pushNotifications, setPushNotifications] = useState(initialData.pushNotifications);

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      emailNotifications,
      dailyReportTime,
      weeklyReportDay,
      monthlyReportDate,
      pushNotifications,
      smsNotifications: false,
      whatsappNotifications: false,
    };

    preferencesService.saveNotifications(payload);
    
    // Brief mock delay to simulate saving preferences to system
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSaving(false);
    onFinish();
  };

  return (
    <form className="ob-pref-step animate-fade-in" onSubmit={handleSubmit}>
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">Notification Preferences</h2>
        <p className="ob-step-header__desc">
          Configure how and when you want to receive business alerts and updates. You can edit these settings anytime.
        </p>
      </div>

      <div className="ob-pref-sections">
        {/* Email Alerts Section */}
        <div className="ob-pref-section">
          <div className="ob-pref-toggle-row">
            <div className="ob-pref-toggle-info">
              <span className="ob-pref-toggle-title">📧 Email Notifications</span>
              <span className="ob-pref-toggle-desc">Receive automated daily snapshots, weekly digests and billing sheets.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailNotifications}
              className={`ob-pref-switch ${emailNotifications ? 'ob-pref-switch--active' : ''}`}
              onClick={() => setEmailNotifications(!emailNotifications)}
            >
              <span className="ob-pref-switch__track">
                <span className="ob-pref-switch__thumb" />
              </span>
            </button>
          </div>

          {emailNotifications && (
            <div className="ob-pref-sub-settings animate-fade-in">
              <div className="ob-pref-form-grid">
                <div className="ob-field">
                  <label className="ob-field__label">Daily Report Timing</label>
                  <input
                    type="time"
                    className="ob-field__input"
                    value={dailyReportTime}
                    onChange={(e) => setDailyReportTime(e.target.value)}
                  />
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Weekly Report Day</label>
                  <select
                    className="ob-field__input ob-field__select"
                    value={weeklyReportDay}
                    onChange={(e) => setWeeklyReportDay(e.target.value)}
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">Monthly Report Date</label>
                  <select
                    className="ob-field__input ob-field__select"
                    value={monthlyReportDate}
                    onChange={(e) => setMonthlyReportDate(e.target.value)}
                  >
                    {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
                      <option key={d} value={d}>{d}{d === '1' ? 'st' : d === '2' ? 'nd' : d === '3' ? 'rd' : 'th'} of the Month</option>
                    ))}
                    <option value="last">Last Day of Month</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Push Notifications */}
        <div className="ob-pref-section">
          <div className="ob-pref-toggle-row">
            <div className="ob-pref-toggle-info">
              <span className="ob-pref-toggle-title">💻 Browser Push Notifications</span>
              <span className="ob-pref-toggle-desc">Get instant low-stock alerts and transaction confirmations.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pushNotifications}
              className={`ob-pref-switch ${pushNotifications ? 'ob-pref-switch--active' : ''}`}
              onClick={() => setPushNotifications(!pushNotifications)}
            >
              <span className="ob-pref-switch__track">
                <span className="ob-pref-switch__thumb" />
              </span>
            </button>
          </div>
        </div>

        {/* SMS Notifications (Coming Soon) */}
        <div className="ob-pref-section ob-pref-section--disabled">
          <div className="ob-pref-toggle-row">
            <div className="ob-pref-toggle-info">
              <span className="ob-pref-toggle-title">
                💬 SMS Notifications
                <span className="ob-pref-coming-soon">Coming Soon</span>
              </span>
              <span className="ob-pref-toggle-desc">Receive critical credit balances directly via mobile SMS messages.</span>
            </div>
            <button
              type="button"
              disabled
              className="ob-pref-switch"
            >
              <span className="ob-pref-switch__track">
                <span className="ob-pref-switch__thumb" />
              </span>
            </button>
          </div>
        </div>

        {/* WhatsApp Notifications (Coming Soon) */}
        <div className="ob-pref-section ob-pref-section--disabled">
          <div className="ob-pref-toggle-row">
            <div className="ob-pref-toggle-info">
              <span className="ob-pref-toggle-title">
                🟢 WhatsApp Business Notifications
                <span className="ob-pref-coming-soon">Coming Soon</span>
              </span>
              <span className="ob-pref-toggle-desc">Send automated credit recovery templates to customer WhatsApp.</span>
            </div>
            <button
              type="button"
              disabled
              className="ob-pref-switch"
            >
              <span className="ob-pref-switch__track">
                <span className="ob-pref-switch__thumb" />
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="ob-nav ob-pref-nav">
        <button type="button" className="ob-btn ob-btn--ghost" onClick={onBack} disabled={saving}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
        <button type="submit" className="ob-btn ob-btn--primary" disabled={saving}>
          {saving ? (
            <>
              <span className="ob-btn__spinner" /> Saving...
            </>
          ) : (
            <>
              Finish & Go to Dashboard
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
