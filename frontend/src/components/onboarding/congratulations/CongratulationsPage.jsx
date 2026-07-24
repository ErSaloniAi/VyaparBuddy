import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { manualDataService } from '../../../services/manualDataService';
import { preferencesService } from '../../../services/preferencesService';
import { authService } from '../../../api/authService';
import { setupStatusService } from '../../../services/setupStatusService';
import './CongratulationsPage.css';

export default function CongratulationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const STEPS_LIST = [
    { id: 'business_info', label: t('onboarding.business_info.title', 'Business Info'), desc: t('onboarding.business_info.subtitle', 'Name, location & contact details') },
    { id: 'business_type', label: t('onboarding.business_type.title', 'Business Type'), desc: t('onboarding.business_type.subtitle', 'Personalized industry modules') },
    { id: 'configuration', label: t('onboarding.config.title', 'Configuration'), desc: t('onboarding.config.subtitle', 'Features & toggles set up') },
    { id: 'products', label: t('manual.modules.products.label', 'Products'), desc: t('manual.modules.products.desc', 'Items & SKU catalog') },
    { id: 'customers', label: t('manual.modules.customers.label', 'Customers'), desc: t('manual.modules.customers.desc', 'Customer contact book') },
    { id: 'suppliers', label: t('manual.modules.suppliers.label', 'Suppliers'), desc: t('manual.modules.suppliers.desc', 'Supplier database') },
    { id: 'employees', label: t('manual.modules.employees.label', 'Employees'), desc: t('manual.modules.employees.desc', 'Staff rosters & salaries') },
    { id: 'financials', label: t('settings.tabs.financials', 'Financial Setup'), desc: t('manual.modules.pending_supplier_payments.desc', 'Opening cash, bank & costs') },
    { id: 'ai_prefs', label: t('settings.tabs.ai', 'AI Preferences'), desc: t('settings.ai.title', 'Report languages & goals') },
    { id: 'notifications', label: t('today.timeline.notifications', 'Notifications'), desc: t('settings.system.title', 'Email schedules & timings') },
  ];

  // Load data from services
  const user = authService.getStoredUser() || {};
  const localDraft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
  const onboardingData = localDraft.data || {};

  const statuses = manualDataService.getStatuses();
  const financials = preferencesService.getFinancials();
  const aiPrefs = preferencesService.getAiPrefs();
  const notifications = preferencesService.getNotifications();

  const products = manualDataService.getRecords('products');
  const customers = manualDataService.getRecords('customers');
  const suppliers = manualDataService.getRecords('suppliers');
  const employees = manualDataService.getRecords('employees');

  // ─── Completion Logic ──────────────────────────────────────────────────────

  const stepCompletion = useMemo(() => {
    const isGstSet = onboardingData.gstRegistered !== undefined;
    const hasType = Boolean(onboardingData.businessType);

    const completedMap = {
      business_info: Boolean(onboardingData.businessName || user.business_name),
      business_type: hasType,
      configuration: hasType && Object.keys(onboardingData.config || {}).length > 0,
      products: products.length > 0 || statuses.products === 'skipped',
      customers: customers.length > 0 || statuses.customers === 'skipped',
      suppliers: suppliers.length > 0 || statuses.suppliers === 'skipped',
      employees: employees.length > 0 || statuses.employees === 'skipped',
      financials: Boolean(financials.openingCash || financials.bankBalance || financials.upiBalance),
      ai_prefs: aiPrefs.helpAreas && aiPrefs.helpAreas.length > 0,
      notifications: Boolean(notifications.dailyReportTime),
    };

    const totalSteps = STEPS_LIST.length;
    const completedCount = Object.values(completedMap).filter(Boolean).length;
    const percentage = Math.round((completedCount / totalSteps) * 100);

    return { completedMap, percentage, completedCount, totalSteps };
  }, [onboardingData, user, products, customers, suppliers, employees, statuses, financials, aiPrefs, notifications]);

  // ─── Health & Setup Metrics ────────────────────────────────────────────────

  const setupStats = useMemo(() => {
    // Financial calculations
    const cash = Number(financials.openingCash) || 0;
    const bank = Number(financials.bankBalance) || 0;
    const upi = Number(financials.upiBalance) || 0;
    const wallet = Number(financials.walletBalance) || 0;
    const totalCash = cash + bank + upi + wallet;

    const inventory = Number(financials.inventoryValue) || 0;
    const receivables = Number(financials.outstandingCustomer) || 0;
    const payables = Number(financials.outstandingSupplier) || 0;

    // Monthly expenses
    const rent = Number(financials.monthlyRent) || 0;
    const wages = Number(financials.salaryExpense) || 0;
    const electricity = Number(financials.electricity) || 0;
    const internet = Number(financials.internet) || 0;
    const transport = Number(financials.transport) || 0;
    const other = Number(financials.otherExpenses) || 0;
    const monthlyExpenses = rent + wages + electricity + internet + transport + other;

    return {
      productsCount: products.length,
      customersCount: customers.length,
      suppliersCount: suppliers.length,
      employeesCount: employees.length,
      totalCash,
      inventory,
      receivables,
      payables,
      monthlyExpenses,
    };
  }, [products, customers, suppliers, employees, financials]);

  // Health assessment score card
  const businessHealth = useMemo(() => {
    const cashRatio = setupStats.totalCash > 0 ? 1 : 0;
    const stockRatio = setupStats.inventory > 0 ? 1 : 0;
    const expenseRatio = setupStats.monthlyExpenses > 0 ? 1 : 0;
    const score = cashRatio + stockRatio + expenseRatio;

    if (score === 3) return { grade: t('today.timeline.healthy', 'Healthy'), desc: 'Your assets, cash drawer and operational cost profiles are fully mapped.', color: '#06D6A0' };
    if (score >= 1) return { grade: 'Moderate', desc: 'Balances set up. Track sales and purchases regularly to forecast cash flow.', color: '#FBBF24' };
    return { grade: 'Not Mapped', desc: 'Add balances to view cash flow forecasts and insights.', color: '#EF4444' };
  }, [setupStats, t]);

  const handleLaunch = () => {
    // Set a flag to display the Welcome Modal on dashboard mount
    setupStatusService.markSetupComplete();
    localStorage.setItem('vyaparbuddy_show_welcome_modal', 'true');
    navigate('/dashboard', { replace: true });
  };

  const handleEdit = () => {
    navigate('/onboarding', { replace: true });
  };

  const handleSkip = () => {
    setupStatusService.markSetupComplete();
    localStorage.setItem('vyaparbuddy_show_welcome_modal', 'true');
    navigate('/dashboard', { replace: true });
  };

  // Circular progress calculations
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stepCompletion.percentage / 100) * circumference;

  return (
    <div className="ob-page ob-congrats-page">
      {/* Background orbs */}
      <div className="ob-page__bg">
        <div className="ob-page__orb ob-page__orb--1" />
        <div className="ob-page__orb ob-page__orb--2" />
        <div className="ob-page__noise" />
      </div>

      <div className="ob-page__content ob-congrats-content animate-fade-in">
        <div className="ob-step-header">
          <span className="ob-congrats-badge">{t('onboarding.complete.title', 'Congratulations! 🎉')}</span>
          <h1 className="ob-step-header__title">{t('onboarding.ready.title', 'Your Business Is Ready')}</h1>
          <p className="ob-step-header__desc">
            {t('onboarding.complete.subtitle', 'You have successfully configured the workspace structure for your business.')}
          </p>
        </div>

        {/* Progress & Health Score Grid */}
        <div className="ob-congrats-status-grid">
          {/* Circular Progress Bar */}
          <div className="ob-congrats-progress-card">
            <div className="ob-congrats-progress-circle">
              <svg className="ob-circle-svg" width="130" height="130">
                <circle className="ob-circle-bg" cx="65" cy="65" r={radius} strokeWidth="8" />
                <circle
                  className="ob-circle-fill"
                  cx="65"
                  cy="65"
                  r={radius}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="ob-progress-text">
                <span className="ob-progress-pct">{stepCompletion.percentage}%</span>
                <span className="ob-progress-label">{t('common.complete', 'Complete')}</span>
              </div>
            </div>
            <div className="ob-progress-detail">
              <span>{stepCompletion.completedCount} {t('settings.profile.state', 'of')} {stepCompletion.totalSteps} {t('landing.hero.businesses', 'modules')}</span>
            </div>
          </div>

          {/* Business Health Card */}
          <div className="ob-congrats-health-card">
            <h3 className="ob-congrats-health-title">{t('today.kpis.stock_health', 'Business Profile Health')}</h3>
            <div className="ob-congrats-health-badge" style={{ backgroundColor: `${businessHealth.color}15`, color: businessHealth.color, borderColor: `${businessHealth.color}30` }}>
              {businessHealth.grade}
            </div>
            <p className="ob-congrats-health-desc">{businessHealth.desc}</p>
          </div>
        </div>

        {/* Cards mapping step status */}
        <div className="ob-congrats-cards">
          <h3 className="ob-congrats-section-title">{t('onboarding.welcome.progress_lbl', 'Setup Checklist')}</h3>
          <div className="ob-congrats-grid">
            {STEPS_LIST.map((step) => {
              const isCompleted = stepCompletion.completedMap[step.id];
              return (
                <div key={step.id} className={`ob-congrats-card ${isCompleted ? 'ob-congrats-card--completed' : ''}`}>
                  <span className="ob-congrats-card-status">
                    {isCompleted ? (
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6L4.5 8.5L10 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      '○'
                    )}
                  </span>
                  <div className="ob-congrats-card-info">
                    <span className="ob-congrats-card-label">{step.label}</span>
                    <span className="ob-congrats-card-desc">{step.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Business Stats values */}
        <div className="ob-congrats-stats">
          <h3 className="ob-congrats-section-title">{t('landing.reports_section.title', 'Setup Summary Metrics')}</h3>
          <div className="ob-congrats-stats-grid">
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('manual.modules.products.label', 'Products')}</span>
              <span className="ob-congrats-stat-value">{setupStats.productsCount} {t('common.loading', 'added')}</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('manual.modules.customers.label', 'Contacts')}</span>
              <span className="ob-congrats-stat-value">{setupStats.customersCount + setupStats.suppliersCount} profiles</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('manual.modules.employees.label', 'Employees')}</span>
              <span className="ob-congrats-stat-value">{setupStats.employeesCount} staff</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('today.kpis.cash', 'Available Cash')}</span>
              <span className="ob-congrats-stat-value">₹{setupStats.totalCash.toLocaleString('en-IN')}</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('settings.profile.gstin', 'Inventory Value')}</span>
              <span className="ob-congrats-stat-value">₹{setupStats.inventory.toLocaleString('en-IN')}</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('today.kpis.pending', 'Receivables')}</span>
              <span className="ob-congrats-stat-value">₹{setupStats.receivables.toLocaleString('en-IN')}</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('today.timeline.supplier_due', 'Payables')}</span>
              <span className="ob-congrats-stat-value">₹{setupStats.payables.toLocaleString('en-IN')}</span>
            </div>
            <div className="ob-congrats-stat">
              <span className="ob-congrats-stat-label">{t('today.kpis.expenses', 'Monthly Expenses')}</span>
              <span className="ob-congrats-stat-value">₹{setupStats.monthlyExpenses.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="ob-congrats-footer">
          <button className="ob-btn ob-btn--ghost" onClick={handleEdit}>
            {t('common.edit')}
          </button>
          <button className="ob-btn ob-btn--ghost" onClick={handleSkip}>
            {t('onboarding.welcome.skip_btn')}
          </button>
          <button className="ob-btn ob-btn--primary ob-btn--lg" onClick={handleLaunch}>
            {t('onboarding.complete.dashboard_btn', 'Launch Dashboard')}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 9H14M14 9L9.5 4.5M14 9L9.5 13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
