import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { preferencesService } from '../../../../services/preferencesService';

// ─── Financials Form Schema ──────────────────────────────────────────────────

const financialsSchema = z.object({
  openingCash: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  bankBalance: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  upiBalance: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  walletBalance: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  inventoryValue: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  outstandingCustomer: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  outstandingSupplier: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  monthlyRent: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  salaryExpense: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  electricity: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  internet: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  transport: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  otherExpenses: z.string().refine((val) => !val || !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Must be a positive number',
  }),
  financialYear: z.string(),
  currency: z.string(),
  gstRegistration: z.string(),
});

export default function FinancialSetupStep({ onNext }) {
  const { t } = useTranslation();
  const initialData = preferencesService.getFinancials();
  const [activeTooltip, setActiveTooltip] = useState(null);

  const TOOLTIPS = {
    openingCash: t('settings.financials.tooltip_opening_cash', 'Total physical cash currently available in your shop drawer.'),
    bankBalance: t('settings.financials.tooltip_bank_balance', 'Total available balance across all your business bank accounts.'),
    upiBalance: t('settings.financials.tooltip_upi_balance', 'Current balance linked to Google Pay, PhonePe, Paytm or other business UPI setups.'),
    walletBalance: t('settings.financials.tooltip_wallet_balance', 'Money in digital wallets (Paytm, Mobikwik, Amazon Pay, etc.).'),
    inventoryValue: t('settings.financials.tooltip_inventory_value', 'The total value of your current stock calculated at cost price.'),
    outstandingCustomer: t('settings.financials.tooltip_outstanding_customer', 'Total unpaid payments that your customers currently owe you.'),
    outstandingSupplier: t('settings.financials.tooltip_outstanding_supplier', 'Total pending dues that you owe to your suppliers.'),
    monthlyRent: t('settings.financials.tooltip_monthly_rent', 'Shop, office, or warehouse monthly rent payment.'),
    salaryExpense: t('settings.financials.tooltip_salary_expense', 'Total monthly wage payments for all employees.'),
    electricity: t('settings.financials.tooltip_electricity', 'Average monthly electricity utility bill cost.'),
    internet: t('settings.financials.tooltip_internet', 'Monthly cost for office broadband/mobile internet connection.'),
    transport: t('settings.financials.tooltip_transport', 'Monthly delivery, fuel, or vehicle travel expenses.'),
    otherExpenses: t('settings.financials.tooltip_other_expenses', 'Miscellaneous monthly costs (tea, cleaning, petty cash, etc.).'),
    financialYear: t('settings.financials.tooltip_financial_year', 'Select the financial accounting period for your tax filing (e.g. FY 2026-27).'),
    currency: t('settings.financials.tooltip_currency', 'Your primary currency for billing and bookkeeping.'),
    gstRegistration: t('settings.financials.tooltip_gst', 'Your GST status (Composition, Regular scheme, or Unregistered).'),
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(financialsSchema),
    defaultValues: initialData,
  });

  const onSubmit = (data) => {
    preferencesService.saveFinancials(data);
    onNext();
  };

  const toggleTooltip = (field) => {
    setActiveTooltip(activeTooltip === field ? null : field);
  };

  const renderLabel = (field, labelText) => (
    <div className="ob-pref-label-wrap">
      <label className="ob-field__label">{labelText}</label>
      <div className="ob-pref-tooltip-container">
        <button
          type="button"
          className="ob-pref-tooltip-trigger"
          onMouseEnter={() => setActiveTooltip(field)}
          onMouseLeave={() => setActiveTooltip(null)}
          onClick={() => toggleTooltip(field)}
          aria-label={`Help description for ${labelText}`}
        >
          ?
        </button>
        {activeTooltip === field && (
          <div className="ob-pref-tooltip-card animate-fade-in">
            {TOOLTIPS[field]}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <form className="ob-pref-step animate-fade-in" onSubmit={handleSubmit(onSubmit)}>
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">{t('settings.tabs.financials', 'Business Financial Setup')}</h2>
        <p className="ob-step-header__desc">
          {t('settings.financials.subtitle', 'Provide your opening balances and monthly operational expenses to help VyaparBuddy track your cash flow.')}
        </p>
      </div>

      <div className="ob-pref-sections">
        {/* Section 1: Balances */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">💵 {t('today.kpis.cash', 'Opening Balances')}</h3>
          <div className="ob-pref-form-grid">
            <div className="ob-field">
              {renderLabel('openingCash', t('common.opening_cash', 'Opening Cash'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.openingCash ? 'ob-field__input--error' : ''}`}
                {...register('openingCash')}
              />
              {errors.openingCash && <p className="ob-field__error">{errors.openingCash.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('bankBalance', t('settings.financials.bank_balance', 'Bank Balance'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.bankBalance ? 'ob-field__input--error' : ''}`}
                {...register('bankBalance')}
              />
              {errors.bankBalance && <p className="ob-field__error">{errors.bankBalance.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('upiBalance', t('settings.financials.upi_balance', 'UPI Balance'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.upiBalance ? 'ob-field__input--error' : ''}`}
                {...register('upiBalance')}
              />
              {errors.upiBalance && <p className="ob-field__error">{errors.upiBalance.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('walletBalance', t('settings.financials.wallet_balance', 'Digital Wallets'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.walletBalance ? 'ob-field__input--error' : ''}`}
                {...register('walletBalance')}
              />
              {errors.walletBalance && <p className="ob-field__error">{errors.walletBalance.message}</p>}
            </div>
          </div>
        </div>

        {/* Section 2: Values & Pending */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">📦 {t('manual.modules.products.label', 'Inventory & Dues')}</h3>
          <div className="ob-pref-form-grid">
            <div className="ob-field">
              {renderLabel('inventoryValue', t('settings.profile.gstin', 'Stock Inventory Value'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.inventoryValue ? 'ob-field__input--error' : ''}`}
                {...register('inventoryValue')}
              />
              {errors.inventoryValue && <p className="ob-field__error">{errors.inventoryValue.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('outstandingCustomer', t('today.kpis.pending', 'Customer Outstanding'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.outstandingCustomer ? 'ob-field__input--error' : ''}`}
                {...register('outstandingCustomer')}
              />
              {errors.outstandingCustomer && <p className="ob-field__error">{errors.outstandingCustomer.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('outstandingSupplier', t('today.timeline.supplier_due', 'Supplier Outstanding'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.outstandingSupplier ? 'ob-field__input--error' : ''}`}
                {...register('outstandingSupplier')}
              />
              {errors.outstandingSupplier && <p className="ob-field__error">{errors.outstandingSupplier.message}</p>}
            </div>
          </div>
        </div>

        {/* Section 3: Monthly Expenses */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">💸 {t('today.kpis.expenses', 'Monthly Operational Expenses')}</h3>
          <div className="ob-pref-form-grid">
            <div className="ob-field">
              {renderLabel('monthlyRent', t('settings.financials.monthly_rent', 'Shop Rent'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.monthlyRent ? 'ob-field__input--error' : ''}`}
                {...register('monthlyRent')}
              />
              {errors.monthlyRent && <p className="ob-field__error">{errors.monthlyRent.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('salaryExpense', t('settings.financials.salary_expense', 'Staff Wages'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.salaryExpense ? 'ob-field__input--error' : ''}`}
                {...register('salaryExpense')}
              />
              {errors.salaryExpense && <p className="ob-field__error">{errors.salaryExpense.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('electricity', t('settings.financials.electricity', 'Electricity'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.electricity ? 'ob-field__input--error' : ''}`}
                {...register('electricity')}
              />
              {errors.electricity && <p className="ob-field__error">{errors.electricity.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('internet', t('settings.financials.internet', 'Internet / Phone'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.internet ? 'ob-field__input--error' : ''}`}
                {...register('internet')}
              />
              {errors.internet && <p className="ob-field__error">{errors.internet.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('transport', t('settings.financials.transport', 'Transport / Fuel'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.transport ? 'ob-field__input--error' : ''}`}
                {...register('transport')}
              />
              {errors.transport && <p className="ob-field__error">{errors.transport.message}</p>}
            </div>

            <div className="ob-field">
              {renderLabel('otherExpenses', t('settings.financials.other_expenses', 'Other Expenses'))}
              <input
                type="text"
                placeholder="₹ 0.00"
                className={`ob-field__input ${errors.otherExpenses ? 'ob-field__input--error' : ''}`}
                {...register('otherExpenses')}
              />
              {errors.otherExpenses && <p className="ob-field__error">{errors.otherExpenses.message}</p>}
            </div>
          </div>
        </div>

        {/* Section 4: General Settings */}
        <div className="ob-pref-section">
          <h3 className="ob-pref-section-title">⚙️ {t('dashboard.nav.settings', 'General Settings')}</h3>
          <div className="ob-pref-form-grid">
            <div className="ob-field">
              {renderLabel('financialYear', t('settings.financials.financial_year', 'Financial Year'))}
              <select className="ob-field__input ob-field__select" {...register('financialYear')}>
                <option value="2026-27">FY 2026-27 (Apr-Mar)</option>
                <option value="2025-26">FY 2025-26 (Apr-Mar)</option>
              </select>
            </div>

            <div className="ob-field">
              {renderLabel('currency', t('settings.financials.primary_currency', 'Primary Currency'))}
              <select className="ob-field__input ob-field__select" {...register('currency')}>
                <option value="INR">Indian Rupee (INR, ₹)</option>
                <option value="USD">US Dollar (USD, $)</option>
                <option value="EUR">Euro (EUR, €)</option>
              </select>
            </div>

            <div className="ob-field">
              {renderLabel('gstRegistration', t('onboarding.business_info.gst_registered', 'GST Registration Scheme'))}
              <select className="ob-field__input ob-field__select" {...register('gstRegistration')}>
                <option value="no">{t('settings.profile.gst_exempt', 'Not Registered / Exempt')}</option>
                <option value="regular">{t('settings.profile.gst_regular', 'Regular Scheme')}</option>
                <option value="composition">{t('settings.profile.gst_composition', 'Composition Scheme')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="ob-nav ob-pref-nav">
        <div />
        <button type="submit" className="ob-btn ob-btn--primary">
          {t('common.continue')}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </form>
  );
}
