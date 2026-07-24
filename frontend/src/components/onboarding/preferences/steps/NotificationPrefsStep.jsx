import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { preferencesService } from '../../../../services/preferencesService';

export default function NotificationPrefsStep({ onBack, onFinish }) {
  const { t } = useTranslation();
  const initialData = preferencesService.getNotifications();

  const DAYS_OF_WEEK = [
    { id: 'Monday', label: t('settings.system.monday', 'Monday') },
    { id: 'Tuesday', label: t('settings.system.tuesday', 'Tuesday') },
    { id: 'Wednesday', label: t('settings.system.wednesday', 'Wednesday') },
    { id: 'Thursday', label: t('settings.system.thursday', 'Thursday') },
    { id: 'Friday', label: t('settings.system.friday', 'Friday') },
    { id: 'Saturday', label: t('settings.system.saturday', 'Saturday') },
    { id: 'Sunday', label: t('settings.system.sunday', 'Sunday') },
  ];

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
        <h2 className="ob-step-header__title">{t('today.timeline.notifications', 'Notification Preferences')}</h2>
        <p className="ob-step-header__desc">
          {t('settings.system.subtitle', 'Configure how and when you want to receive business alerts and updates. You can edit these settings anytime.')}
        </p>
      </div>

      <div className="ob-pref-sections">
        {/* Email Alerts Section */}
        <div className="ob-pref-section">
          <div className="ob-pref-toggle-row">
            <div className="ob-pref-toggle-info">
              <span className="ob-pref-toggle-title">📧 {t('settings.profile.email', 'Email Notifications')}</span>
              <span className="ob-pref-toggle-desc">{t('landing.reports_section.desc', 'Receive automated daily snapshots, weekly digests and billing sheets.')}</span>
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
                  <label className="ob-field__label">{t('settings.system.daily_report_timing', 'Daily Report Timing')}</label>
                  <input
                    type="time"
                    className="ob-field__input"
                    value={dailyReportTime}
                    onChange={(e) => setDailyReportTime(e.target.value)}
                  />
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('settings.system.weekly_report_day', 'Weekly Report Day')}</label>
                  <select
                    className="ob-field__input ob-field__select"
                    value={weeklyReportDay}
                    onChange={(e) => setWeeklyReportDay(e.target.value)}
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d.id} value={d.id}>{d.label}</option>
                    ))}
                  </select>
                </div>

                <div className="ob-field">
                  <label className="ob-field__label">{t('settings.system.monthly_report_date', 'Monthly Report Date')}</label>
                  <select
                    className="ob-field__input ob-field__select"
                    value={monthlyReportDate}
                    onChange={(e) => setMonthlyReportDate(e.target.value)}
                  >
                    {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
                      <option key={d} value={d}>{d}{d === '1' ? 'st' : d === '2' ? 'nd' : d === '3' ? 'rd' : 'th'} {t('settings.system.of_month', 'of the Month')}</option>
                    ))}
                    <option value="last">{t('settings.system.last_day', 'Last Day of Month')}</option>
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
              <span className="ob-pref-toggle-title">💻 {t('settings.system.browser_push', 'Browser Push Notifications')}</span>
              <span className="ob-pref-toggle-desc">{t('features.items.smart_alerts_desc', 'Get instant low-stock alerts and transaction confirmations.')}</span>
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
                💬 {t('settings.system.sms_notif', 'SMS Notifications')}
                <span className="ob-pref-coming-soon">{t('common.coming_soon', 'Coming Soon')}</span>
              </span>
              <span className="ob-pref-toggle-desc">{t('settings.system.sms_desc', 'Receive critical credit balances directly via mobile SMS messages.')}</span>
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
                🟢 {t('settings.system.whatsapp_notif', 'WhatsApp Business Notifications')}
                <span className="ob-pref-coming-soon">{t('common.coming_soon', 'Coming Soon')}</span>
              </span>
              <span className="ob-pref-toggle-desc">{t('settings.system.whatsapp_desc', 'Send automated credit recovery templates to customer WhatsApp.')}</span>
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
          {t('common.back')}
        </button>
        <button type="submit" className="ob-btn ob-btn--primary" disabled={saving}>
          {saving ? (
            <>
              <span className="ob-btn__spinner" /> {t('common.saving')}
            </>
          ) : (
            <>
              {t('onboarding.complete.dashboard_btn', 'Finish & Go to Dashboard')}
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
