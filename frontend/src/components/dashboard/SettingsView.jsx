import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { manualDataService } from '../../services/manualDataService';
import ConfirmDialog from '../common/ConfirmDialog';

export default function SettingsView({
  businessName,
  setBusinessName,
  user,
  setUser,
  showToast,
  navigate
}) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('profile');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Form states
  const [profile, setProfile] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    address: '',
    state: 'Gujarat',
    gstin: '',
  });

  const [taxation, setTaxation] = useState({
    enableGst: true,
    gstFrequency: 'quarterly',
    defaultGstRate: 18,
  });

  const [financial, setFinancial] = useState({
    currency: 'INR',
    fiscalYear: 'april_march',
    invoicePrefix: 'INV-',
    defaultPaymentMode: 'upi',
  });

  const [aiPrefs, setAiPrefs] = useState({
    enableStockAlerts: true,
    enableWaReminders: true,
    enableVendorSuggestions: true,
  });

  // Load existing configuration from backend API and localStorage
  useEffect(() => {
    const fetchBackendProfile = async () => {
      try {
        const { api } = await import('../../api/authService');
        const { data: bData } = await api.get('/auth/business/me/');
        if (bData) {
          setProfile({
            businessName: bData.name || businessName || '',
            ownerName: bData.owner_name || user.full_name || '',
            phone: bData.phone || user.phone || '',
            email: user.email || '',
            address: bData.address || '',
            state: bData.state || 'Gujarat',
            gstin: bData.gstin || '',
          });
        }
      } catch (err) {
        // Fallback to localStorage draft
        const draft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
        const bName = draft.data?.businessName || businessName || '';
        setProfile({
          businessName: bName,
          ownerName: user.full_name || draft.data?.ownerName || '',
          phone: user.phone || draft.data?.phone || '',
          email: user.email || draft.data?.email || '',
          address: draft.data?.address || '',
          state: draft.data?.state || 'Gujarat',
          gstin: draft.data?.gstin || '',
        });
      }
    };

    fetchBackendProfile();

    const storedTax = JSON.parse(localStorage.getItem('vyaparbuddy_settings_taxation') || '{}');
    setTaxation({
      enableGst: storedTax.enableGst !== undefined ? storedTax.enableGst : true,
      gstFrequency: storedTax.gstFrequency || 'quarterly',
      defaultGstRate: storedTax.defaultGstRate || 18,
    });

    const storedFin = JSON.parse(localStorage.getItem('vyaparbuddy_settings_financial') || '{}');
    setFinancial({
      currency: storedFin.currency || 'INR',
      fiscalYear: storedFin.fiscalYear || 'april_march',
      invoicePrefix: storedFin.invoicePrefix || 'INV-',
      defaultPaymentMode: storedFin.defaultPaymentMode || 'upi',
    });

    const storedAi = JSON.parse(localStorage.getItem('vyaparbuddy_settings_ai') || '{}');
    setAiPrefs({
      enableStockAlerts: storedAi.enableStockAlerts !== undefined ? storedAi.enableStockAlerts : true,
      enableWaReminders: storedAi.enableWaReminders !== undefined ? storedAi.enableWaReminders : true,
      enableVendorSuggestions: storedAi.enableVendorSuggestions !== undefined ? storedAi.enableVendorSuggestions : true,
    });
  }, [businessName, user]);

  // Save Settings
  const saveProfile = async (e) => {
    e.preventDefault();
    // Update local onboarding draft
    const draft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
    if (!draft.data) draft.data = {};
    draft.data.businessName = profile.businessName;
    draft.data.ownerName = profile.ownerName;
    draft.data.phone = profile.phone;
    draft.data.email = profile.email;
    draft.data.address = profile.address;
    draft.data.state = profile.state;
    draft.data.gstin = profile.gstin;
    localStorage.setItem('vyaparbuddy_onboarding_draft', JSON.stringify(draft));

    // Update parent page state
    setBusinessName(profile.businessName);
    setUser({ ...user, full_name: profile.ownerName, phone: profile.phone, email: profile.email });
    
    // Save to backend API
    try {
      const { api } = await import('../../api/authService');
      await api.patch('/auth/business/me/', {
        name: profile.businessName,
        owner_name: profile.ownerName,
        phone: profile.phone,
        address: profile.address,
        state: profile.state,
        gstin: profile.gstin
      });
    } catch (err) {
      console.error("Failed to sync profile to server:", err);
    }

    showToast('Business Profile updated successfully.');
  };

  const saveTaxation = (e) => {
    e.preventDefault();
    localStorage.setItem('vyaparbuddy_settings_taxation', JSON.stringify(taxation));
    showToast('Taxation Preferences saved.');
  };

  const saveFinancial = (e) => {
    e.preventDefault();
    localStorage.setItem('vyaparbuddy_settings_financial', JSON.stringify(financial));
    showToast('Accounting Configurations saved.');
  };

  const saveAiPrefs = (e) => {
    e.preventDefault();
    localStorage.setItem('vyaparbuddy_settings_ai', JSON.stringify(aiPrefs));
    showToast('AI Automation preferences updated.');
  };

  // Factory reset database
  const handleFactoryReset = () => {
    setShowResetConfirm(true);
  };

  const confirmFactoryReset = () => {
    localStorage.removeItem('vyaparbuddy_products');
    localStorage.removeItem('vyaparbuddy_customers');
    localStorage.removeItem('vyaparbuddy_suppliers');
    localStorage.removeItem('vyaparbuddy_today_entries');
    localStorage.removeItem('vyaparbuddy_today_stats');
    localStorage.removeItem('vyaparbuddy_import_history');
    if (showToast) showToast('All operational records cleared.');
    setShowResetConfirm(false);
    window.location.reload();
  };

  // Export JSON Dump
  const exportBackupJSON = () => {
    const dump = {
      products: manualDataService.getRecords('products'),
      customers: manualDataService.getRecords('customers'),
      suppliers: manualDataService.getRecords('suppliers'),
      entries: dashboardService.getTodayEntries(),
      history: JSON.parse(localStorage.getItem('vyaparbuddy_import_history') || '[]'),
    };

    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `VyaparBuddy_Backup_${new Date().toISOString().substring(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="dp-settings-view animate-fade-in">
      <div className="dp-settings-hdr mb-6">
        <h2 className="dp-ledger-title">Business Operating Configuration</h2>
        <p className="dp-ledger-subtitle">Set up compliance, taxation brackets, billing formats, backup dumps, or adjust AI workflows.</p>
      </div>

      <div className="dp-settings-workspace">
        {/* Left Tab selector */}
        <aside className="dp-reports-sidebar">
          {[
            { id: 'profile', label: `👥 ${t('settings.tabs.profile')}`, desc: 'Addresses & GSTIN details' },
            { id: 'taxation', label: `📊 ${t('settings.tabs.tax')}`, desc: 'Rates & filing intervals' },
            { id: 'financial', label: `💵 ${t('settings.tabs.financials')}`, desc: 'Fractions, prefixes & year' },
            { id: 'ai', label: `🤖 ${t('settings.tabs.ai')}`, desc: 'Intelligent reorder prompts' },
            { id: 'backup', label: `⚙️ ${t('settings.tabs.system')}`, desc: 'Export datasets & reset' },
            { id: 'account', label: `🌐 ${t('settings.tabs.account')}`, desc: 'Language & Preferences' },
          ].map(tabItem => (
            <button
              key={tabItem.id}
              className={`dp-reports-nav-btn ${activeTab === tabItem.id ? 'dp-reports-nav-btn--active' : ''}`}
              onClick={() => setActiveTab(tabItem.id)}
            >
              <div>
                <strong>{tabItem.label}</strong>
                <span className="block text-xs text-slate-500 font-normal mt-0.5">{tabItem.desc}</span>
              </div>
            </button>
          ))}
        </aside>

        {/* Right Tab workspace panels */}
        <main className="dp-settings-main-panel">
          <div className="dp-bi-chart-card w-full">
            
            {/* Panel 1: Profile */}
            {activeTab === 'profile' && (
              <form onSubmit={saveProfile}>
                <h3 className="text-sm font-bold text-slate-200 mb-4">Business Contact Profile</h3>
                
                <div className="dp-manual-fields-grid">
                  <div className="ob-field">
                    <label className="ob-field__label">Business Trade Name *</label>
                    <input
                      value={profile.businessName}
                      onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                      className="ob-field__input"
                      required
                    />
                  </div>
                  <div className="ob-field">
                    <label className="ob-field__label">Authorized Owner Name *</label>
                    <input
                      value={profile.ownerName}
                      onChange={(e) => setProfile({ ...profile, ownerName: e.target.value })}
                      className="ob-field__input"
                      required
                    />
                  </div>
                  <div className="ob-field">
                    <label className="ob-field__label">Primary Phone Number</label>
                    <input
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="ob-field__input"
                    />
                  </div>
                  <div className="ob-field">
                    <label className="ob-field__label">Email Address</label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="ob-field__input"
                    />
                  </div>
                  <div className="ob-field">
                    <label className="ob-field__label">Filing State</label>
                    <input
                      value={profile.state}
                      onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                      className="ob-field__input"
                    />
                  </div>
                  <div className="ob-field">
                    <label className="ob-field__label flex items-center gap-1" title="Format: 2 digits for state code, 10 for PAN, 1 entity code, Z, 1 checksum digit.">
                      Business GSTIN <span className="text-[10px] cursor-help opacity-70">ℹ️</span>
                    </label>
                    <input
                      value={profile.gstin}
                      onChange={(e) => setProfile({ ...profile, gstin: e.target.value })}
                      className="ob-field__input"
                      placeholder="15-character GSTIN"
                    />
                  </div>
                </div>

                <div className="ob-field mt-4">
                  <label className="ob-field__label">Registered Office Address</label>
                  <textarea
                    rows="2"
                    value={profile.address}
                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                    className="ob-field__input"
                  />
                </div>

                <div className="flex justify-end mt-6">
                  <button type="submit" className="ob-btn ob-btn--primary">Save Profile Changes</button>
                </div>
              </form>
            )}

            {/* Panel 2: Taxation */}
            {activeTab === 'taxation' && (
              <form onSubmit={saveTaxation}>
                <h3 className="text-sm font-bold text-slate-200 mb-4">Taxation Settings &amp; GST</h3>
                
                <div className="flex items-center gap-3 mb-6 p-3 bg-slate-900/50 border border-slate-800 rounded-lg">
                  <input
                    type="checkbox"
                    checked={taxation.enableGst}
                    onChange={(e) => setTaxation({ ...taxation, enableGst: e.target.checked })}
                    className="w-4 h-4 cursor-pointer"
                    id="enableGstCheckbox"
                  />
                  <label htmlFor="enableGstCheckbox" className="text-sm font-semibold cursor-pointer">
                    Enable GST Billing Calculations (Default for all items &amp; invoices)
                  </label>
                </div>

                {taxation.enableGst && (
                  <div className="dp-manual-fields-grid">
                    <div className="ob-field">
                      <label className="ob-field__label flex items-center gap-1" title="Select 'Quarterly' if your annual turnover is under ₹5 Cr (QRMP Scheme).">
                        GST Filing Cycle <span className="text-[10px] cursor-help opacity-70">ℹ️</span>
                      </label>
                      <select
                        value={taxation.gstFrequency}
                        onChange={(e) => setTaxation({ ...taxation, gstFrequency: e.target.value })}
                        className="ob-field__input"
                      >
                        <option value="monthly">Monthly GSTR-1 &amp; GSTR-3B</option>
                        <option value="quarterly">Quarterly filing (QRMP Scheme)</option>
                        <option value="annual">Annual GSTR-9</option>
                      </select>
                    </div>

                    <div className="ob-field">
                      <label className="ob-field__label">Default GST Tax Rate %</label>
                      <select
                        value={taxation.defaultGstRate}
                        onChange={(e) => setTaxation({ ...taxation, defaultGstRate: parseInt(e.target.value) })}
                        className="ob-field__input"
                      >
                        <option value="0">0% (Exempt / Nil Rated)</option>
                        <option value="5">5% (FMCG basic foods)</option>
                        <option value="12">12% (Packaged groceries)</option>
                        <option value="18">18% (Standard consumer products)</option>
                        <option value="28">28% (Luxury goods)</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end mt-6">
                  <button type="submit" className="ob-btn ob-btn--primary">Save Taxation Preferences</button>
                </div>
              </form>
            )}

            {/* Panel 3: Financial */}
            {activeTab === 'financial' && (
              <form onSubmit={saveFinancial}>
                <h3 className="text-sm font-bold text-slate-200 mb-4">Financial &amp; Accounts Settings</h3>
                
                <div className="dp-manual-fields-grid">
                  <div className="ob-field">
                    <label className="ob-field__label">Billing Currency</label>
                    <select
                      value={financial.currency}
                      onChange={(e) => setFinancial({ ...financial, currency: e.target.value })}
                      className="ob-field__input"
                    >
                      <option value="INR">₹ INR (Indian Rupee)</option>
                      <option value="USD">$ USD (US Dollar)</option>
                      <option value="EUR">€ EUR (Euro)</option>
                    </select>
                  </div>

                  <div className="ob-field">
                    <label className="ob-field__label flex items-center gap-1" title="In India, standard financial year runs from April 1st to March 31st.">
                      Fiscal Year Period <span className="text-[10px] cursor-help opacity-70">ℹ️</span>
                    </label>
                    <select
                      value={financial.fiscalYear}
                      onChange={(e) => setFinancial({ ...financial, fiscalYear: e.target.value })}
                      className="ob-field__input"
                    >
                      <option value="april_march">April to March (India standard)</option>
                      <option value="jan_dec">January to December (Calendar standard)</option>
                    </select>
                  </div>

                  <div className="ob-field">
                    <label className="ob-field__label">Invoice Number Prefix</label>
                    <input
                      value={financial.invoicePrefix}
                      onChange={(e) => setFinancial({ ...financial, invoicePrefix: e.target.value })}
                      className="ob-field__input"
                    />
                  </div>

                  <div className="ob-field">
                    <label className="ob-field__label">Default Transaction Mode</label>
                    <select
                      value={financial.defaultPaymentMode}
                      onChange={(e) => setFinancial({ ...financial, defaultPaymentMode: e.target.value })}
                      className="ob-field__input"
                    >
                      <option value="upi">📱 UPI QR Codes</option>
                      <option value="cash">💵 Cash In Hand</option>
                      <option value="bank">🏦 Bank Transfer</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end mt-6">
                  <button type="submit" className="ob-btn ob-btn--primary">Save Account Rules</button>
                </div>
              </form>
            )}

            {/* Panel 4: AI Preferences */}
            {activeTab === 'ai' && (
              <form onSubmit={saveAiPrefs}>
                <h3 className="text-sm font-bold text-slate-200 mb-4">AI Copilot &amp; Intelligence Rules</h3>
                
                <div className="flex flex-col gap-4">
                  {[
                    {
                      id: 'alerts',
                      checked: aiPrefs.enableStockAlerts,
                      label: 'Auto-Trigger Low Stock warnings on cockpit page',
                      desc: 'AI will scan stock count against min SKU reorder level and build critical alert cards.',
                      setter: (v) => setAiPrefs({ ...aiPrefs, enableStockAlerts: v }),
                    },
                    {
                      id: 'wa',
                      checked: aiPrefs.enableWaReminders,
                      label: 'Generate click-to-WhatsApp outstanding dues collections reminders',
                      desc: 'Add quick-remind tags next to customer records that have outstanding balance.',
                      setter: (v) => setAiPrefs({ ...aiPrefs, enableWaReminders: v }),
                    },
                    {
                      id: 'vendor',
                      checked: aiPrefs.enableVendorSuggestions,
                      label: 'Trigger vendor reorder transport-saving suggestions',
                      desc: 'Optimize batch procurement orders matching supplier profiles.',
                      setter: (v) => setAiPrefs({ ...aiPrefs, enableVendorSuggestions: v }),
                    },
                  ].map(item => (
                    <div key={item.id} className="flex items-start gap-3 p-3 bg-slate-900/40 border border-slate-800 rounded-lg">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => item.setter(e.target.checked)}
                        className="w-4 h-4 cursor-pointer mt-1"
                        id={`aiSetting_${item.id}`}
                      />
                      <div>
                        <label htmlFor={`aiSetting_${item.id}`} className="text-sm font-semibold cursor-pointer block">{item.label}</label>
                        <span className="text-xs text-slate-400 font-normal mt-1 block">{item.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end mt-6">
                  <button type="submit" className="ob-btn ob-btn--primary">Save AI Configurations</button>
                </div>
              </form>
            )}

            {/* Panel 5: Backup & Reset */}
            {activeTab === 'backup' && (
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-4">System Utilities &amp; Factory Reset</h3>
                <p className="text-xs text-slate-400 mb-6">Manage backups, export data matrices to local devices, or wipe data logs.</p>
                
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center p-4 bg-slate-900/30 border border-slate-800 rounded-lg">
                    <div>
                      <strong className="block text-sm">Download Backup File</strong>
                      <span className="text-xs text-slate-400">Download a full JSON dump of catalogs, logs, and transaction batches.</span>
                    </div>
                    <button className="ob-btn ob-btn--ghost text-xs" onClick={exportBackupJSON}>
                      📥 Export JSON Backup
                    </button>
                  </div>

                  <div className="flex justify-between items-center p-4 bg-slate-900/30 border border-slate-800 rounded-lg">
                    <div>
                      <strong className="block text-sm">Re-run Onboarding Flow</strong>
                      <span className="text-xs text-slate-400">Restart preferences selection, onboarding steps, and profile setup.</span>
                    </div>
                    <button
                      className="ob-btn ob-btn--ghost text-xs"
                      onClick={() => {
                        localStorage.removeItem('vyaparbuddy_setup_completed_flag');
                        navigate('/onboarding');
                      }}
                    >
                      🚀 Setup wizard
                    </button>
                  </div>

                  <div className="flex justify-between items-center p-4 bg-red-950/10 border border-red-900/30 rounded-lg">
                    <div>
                      <strong className="block text-sm text-red-400">Factory Reset Database</strong>
                      <span className="text-xs text-slate-400">Permanently erase all transaction lists, invoices, customers, and inventory data.</span>
                    </div>
                    <button className="ob-btn ob-btn--primary text-xs bg-red-600 hover:bg-red-500 border-none" onClick={handleFactoryReset}>
                      🗑️ Factory Reset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Panel 6: Account & Language */}
            {activeTab === 'account' && (
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-4">{t('settings.account.title')}</h3>
                <p className="text-xs text-slate-400 mb-6">{t('settings.account.lang_label')}</p>
                
                <div className="flex gap-4">
                  {[
                    { code: 'en', native: 'English', label: 'English' },
                    { code: 'hi', native: 'हिंदी', label: 'Hindi' },
                    { code: 'gu', native: 'ગુજરાતી', label: 'Gujarati' },
                  ].map((langItem) => {
                    const isSelected = i18n.language === langItem.code;
                    return (
                      <button
                        key={langItem.code}
                        type="button"
                        className={`ob-btn ${isSelected ? 'ob-btn--primary' : 'ob-btn--ghost'}`}
                        onClick={async () => {
                          i18n.changeLanguage(langItem.code);
                          localStorage.setItem('vyaparbuddy_language', langItem.code);
                          try {
                            const { api: authApi } = await import('../../api/authService');
                            await authApi.patch('/auth/business/me/', { language: langItem.code });
                            showToast('Language updated successfully.');
                          } catch (err) {
                            showToast('Language cached locally. Failed to save to server.');
                          }
                        }}
                      >
                        {langItem.native} ({langItem.label})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Factory Reset Data?"
        message="WARNING: This will clear all local transactions, invoices, products, and customer directories. Do you want to continue?"
        variant="danger"
        confirmText="Reset All Data"
        onConfirm={confirmFactoryReset}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}
