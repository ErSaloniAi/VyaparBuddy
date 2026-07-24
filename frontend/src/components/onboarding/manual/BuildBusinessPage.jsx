import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { manualDataService } from '../../../services/manualDataService';

// Forms
import ProductForm from './forms/ProductForm';
import CustomerForm from './forms/CustomerForm';
import SupplierForm from './forms/SupplierForm';
import EmployeeForm from './forms/EmployeeForm';
import OpeningStockForm from './forms/OpeningStockForm';
import ExpenseForm from './forms/ExpenseForm';
import SimpleModuleForm from './forms/SimpleModuleForm';

import './BuildBusinessPage.css';

export default function BuildBusinessPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [statuses, setStatuses] = useState({});
  const [activeModule, setActiveModule] = useState(null); // moduleId being configured in modal

  const MODULES = [
    { id: 'products', label: t('manual.modules.products.label', 'Products'), icon: '📦', desc: t('manual.modules.products.desc', 'Add items, SKUs, sales and purchase rates'), time: '~3 min', type: 'custom' },
    { id: 'customers', label: t('manual.modules.customers.label', 'Customers'), icon: '👥', desc: t('manual.modules.customers.desc', 'Add customer profiles, phone, GSTIN'), time: '~2 min', type: 'custom' },
    { id: 'suppliers', label: t('manual.modules.suppliers.label', 'Suppliers'), icon: '🚚', desc: t('manual.modules.suppliers.desc', 'Add suppliers, purchase logs, vendor info'), time: '~2 min', type: 'custom' },
    { id: 'employees', label: t('manual.modules.employees.label', 'Employees'), icon: '👷', desc: t('manual.modules.employees.desc', 'Add employee rosters, role, salary'), time: '~2 min', type: 'custom' },
    { id: 'opening_stock', label: t('manual.modules.opening_stock.label', 'Opening Stock'), icon: '📈', desc: t('manual.modules.opening_stock.desc', 'Set initial inventory levels, warehouse info'), time: '~3 min', type: 'custom' },
    { id: 'pending_customer_payments', label: t('manual.modules.pending_customer_payments.label', 'Pending Customer Payments'), icon: '💰', desc: t('manual.modules.pending_customer_payments.desc', 'Track credit, outstanding receivables'), time: '~2 min', type: 'simple' },
    { id: 'pending_supplier_payments', label: t('manual.modules.pending_supplier_payments.label', 'Pending Supplier Payments'), icon: '💳', desc: t('manual.modules.pending_supplier_payments.desc', 'Track payables, credit with vendors'), time: '~2 min', type: 'simple' },
    { id: 'opening_cash', label: t('manual.modules.opening_cash.label', 'Opening Cash'), icon: '💵', desc: t('manual.modules.opening_cash.desc', 'Add opening cash in hand balance'), time: '~1 min', type: 'simple' },
    { id: 'bank_accounts', label: t('manual.modules.bank_accounts.label', 'Bank Accounts'), icon: '🏦', desc: t('manual.modules.bank_accounts.desc', 'Add bank details, opening balance'), time: '~2 min', type: 'simple' },
    { id: 'upi_accounts', label: t('manual.modules.upi_accounts.label', 'UPI Accounts'), icon: '📱', desc: t('manual.modules.upi_accounts.desc', 'Set up merchant UPI IDs, display name'), time: '~1 min', type: 'simple' },
    { id: 'expenses', label: t('manual.modules.expenses.label', 'Expenses'), icon: '💸', desc: t('manual.modules.expenses.desc', 'Track shop expenses, category, payment mode'), time: '~2 min', type: 'custom' },
  ];

  useEffect(() => {
    setStatuses(manualDataService.getStatuses());
  }, []);

  const handleSkip = (moduleId, e) => {
    e.stopPropagation();
    const updated = manualDataService.updateStatus(moduleId, 'skipped');
    if (updated) setStatuses(updated);
  };

  const handleOpenForm = (moduleId) => {
    setActiveModule(moduleId);
  };

  const handleCloseForm = () => {
    setActiveModule(null);
    setStatuses(manualDataService.getStatuses());
  };

  const handleFormSuccess = () => {
    setActiveModule(null);
    setStatuses(manualDataService.getStatuses());
  };

  // Progress calculations
  const progressMetrics = useMemo(() => {
    const total = MODULES.length;
    const completed = Object.values(statuses).filter(s => s === 'completed').length;
    const skipped = Object.values(statuses).filter(s => s === 'skipped').length;
    const percent = Math.round(((completed + skipped) / total) * 100);
    return { completed, skipped, total, percent };
  }, [statuses]);

  const handleFinish = () => {
    navigate('/dashboard', { replace: true });
  };

  const getStatusDetails = (status) => {
    switch (status) {
      case 'completed': return { text: t('common.complete', 'Completed'), cls: 'ob-status--completed' };
      case 'in_progress': return { text: t('common.saving', 'In Progress'), cls: 'ob-status--in-progress' };
      case 'skipped': return { text: t('onboarding.welcome.skip_btn', 'Skipped'), cls: 'ob-status--skipped' };
      default: return { text: t('today.timeline.low_stock', 'Not Started'), cls: 'ob-status--not-started' };
    }
  };

  return (
    <div className="ob-page ob-build-page">
      {/* Background orbs */}
      <div className="ob-page__bg">
        <div className="ob-page__orb ob-page__orb--1" />
        <div className="ob-page__orb ob-page__orb--2" />
        <div className="ob-page__noise" />
      </div>

      <div className="ob-page__content ob-build-content">
        <div className="ob-step-header">
          <h1 className="ob-step-header__title">{t('onboarding.welcome.title', "Let's Build Your Business")}</h1>
          <p className="ob-step-header__desc">
            {t('onboarding.welcome.subtitle', 'Configure modules to customize your VyaparBuddy workspace. Set up in any order or skip to finish later.')}
          </p>
        </div>

        {/* Dynamic Progress indicator */}
        <div className="ob-build-progress-wrap">
          <div className="ob-build-progress-text">
            <span>{t('onboarding.welcome.progress_lbl', 'Setup Progress:')} <strong>{progressMetrics.completed}</strong> {t('settings.profile.state', 'of')} <strong>{progressMetrics.total}</strong> {t('landing.hero.businesses', 'modules')}</span>
            <span>{progressMetrics.percent}% {t('common.complete', 'Done')}</span>
          </div>
          <div className="ob-build-progress-track">
            <div className="ob-build-progress-bar" style={{ width: `${progressMetrics.percent}%` }} />
          </div>
        </div>

        {/* Wizard Card Grid */}
        <div className="ob-build-grid">
          {MODULES.map((module) => {
            const status = statuses[module.id] || 'not_started';
            const details = getStatusDetails(status);

            return (
              <div
                key={module.id}
                className={`ob-build-card ob-build-card--${status}`}
                onClick={() => handleOpenForm(module.id)}
              >
                <div className="ob-build-card__header">
                  <span className="ob-build-card__icon">{module.icon}</span>
                  <span className={`ob-status ${details.cls}`}>{details.text}</span>
                </div>
                <h3 className="ob-build-card__title">{module.label}</h3>
                <p className="ob-build-card__desc">{module.desc}</p>
                <span className="ob-build-card__time">⏱️ {module.time}</span>
                
                <div className="ob-build-card__actions">
                  <button
                    className="ob-btn ob-btn--primary ob-btn--sm"
                    onClick={(e) => { e.stopPropagation(); handleOpenForm(module.id); }}
                  >
                    {status === 'completed' ? t('common.edit') : status === 'in_progress' ? t('common.save', 'Resume') : t('common.add')}
                  </button>
                  {status !== 'completed' && status !== 'skipped' && (
                    <button
                      className="ob-btn ob-btn--ghost ob-btn--sm"
                      onClick={(e) => handleSkip(module.id, e)}
                    >
                      {t('onboarding.welcome.skip_btn', 'Skip')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="ob-build-footer">
          <button className="ob-btn ob-btn--primary ob-btn--lg" onClick={handleFinish}>
            {t('onboarding.complete.dashboard_btn', 'Go to Dashboard')}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 9H14M14 9L9.5 4.5M14 9L9.5 13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Form Overlay Modals */}
      {activeModule && (
        <div className="ob-modal-overlay">
          <div className="ob-modal ob-modal--form animate-scale-in">
            <div className="ob-modal__header">
              <h3>
                {MODULES.find(m => m.id === activeModule)?.icon}{' '}
                {t('common.manage', 'Setup')} {MODULES.find(m => m.id === activeModule)?.label}
              </h3>
              <button className="ob-modal__close" onClick={handleCloseForm} aria-label="Close modal">✕</button>
            </div>
            
            <div className="ob-modal__body">
              {activeModule === 'products' && (
                <ProductForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {activeModule === 'customers' && (
                <CustomerForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {activeModule === 'suppliers' && (
                <SupplierForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {activeModule === 'employees' && (
                <EmployeeForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {activeModule === 'opening_stock' && (
                <OpeningStockForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {activeModule === 'expenses' && (
                <ExpenseForm onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
              {['pending_customer_payments', 'pending_supplier_payments', 'opening_cash', 'bank_accounts', 'upi_accounts'].includes(activeModule) && (
                <SimpleModuleForm moduleId={activeModule} onCancel={handleCloseForm} onSuccess={handleFormSuccess} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
