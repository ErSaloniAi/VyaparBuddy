import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './ContextualNav.css';

export default function ContextualNav({
  sidebarTab,
  setSidebarTab,
  setupProgressPct,
  onSignOut,
  user
}) {
  const { t } = useTranslation();
  const [activeHover, setActiveHover] = useState(null); // 'today', 'products', 'reports', 'settings'

  // Hide nav completely if in immersive entry mode
  if (sidebarTab === 'entry') return null;

  const handleTabButtonClick = (menuKey, defaultTabId) => {
    setSidebarTab(defaultTabId);
    setActiveHover((prev) => (prev === menuKey ? null : menuKey));
  };

  const handleSubItemClick = (tabId) => {
    setSidebarTab(tabId);
    setActiveHover(null);
  };

  return (
    <div className="dp-nav-container">
      {/* ── Desktop Horizontal Hover/Click Navbar ── */}
      <div className="dp-desktop-navbar">
        {/* Group 1: Dashboard / Today */}
        <div
          className="dp-nav-hover-wrapper"
          onMouseEnter={() => setActiveHover('today')}
          onMouseLeave={() => setActiveHover(null)}
        >
          <button
            type="button"
            className={`dp-navbar-tab-btn ${['dashboard', 'entry'].includes(sidebarTab) ? 'active' : ''}`}
            onClick={() => handleTabButtonClick('today', 'dashboard')}
          >
            📅 {t('dashboard.nav.today', 'Dashboard')} <span className="arrow">▼</span>
          </button>

          {activeHover === 'today' && (
            <div className="dp-hover-dropdown animate-scale-in">
              <button
                type="button"
                className={sidebarTab === 'dashboard' ? 'sub-active' : ''}
                onClick={() => handleSubItemClick('dashboard')}
              >
                🏠 {t('dashboard.nav.status_overview', 'Status Overview')}
              </button>
              <button
                type="button"
                className={sidebarTab === 'entry' ? 'sub-active' : ''}
                onClick={() => handleSubItemClick('entry')}
              >
                📝 {t('dashboard.nav.enter_today_data', "Enter Today's Data")}
              </button>
            </div>
          )}
        </div>

        {/* Group 2: Products & Operations */}
        <div
          className="dp-nav-hover-wrapper"
          onMouseEnter={() => setActiveHover('operations')}
          onMouseLeave={() => setActiveHover(null)}
        >
          <button
            type="button"
            className={`dp-navbar-tab-btn ${['products', 'customers', 'suppliers', 'sales', 'purchases', 'expenses', 'import'].includes(sidebarTab) ? 'active' : ''}`}
            onClick={() => handleTabButtonClick('operations', 'products')}
          >
            📦 {t('dashboard.nav.operations', 'Products & Operations')} <span className="arrow">▼</span>
          </button>

          {activeHover === 'operations' && (
            <div className="dp-hover-dropdown dp-hover-dropdown--wide animate-scale-in">
              <div className="dp-dropdown-grid">
                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.ledgers', 'Products & Directory')}</span>
                  <button
                    type="button"
                    className={sidebarTab === 'products' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('products')}
                  >
                    📦 {t('dashboard.nav.products_ledger', 'Products Ledger')}
                  </button>
                  <button
                    type="button"
                    className={sidebarTab === 'customers' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('customers')}
                  >
                    👥 {t('dashboard.nav.customers_list', 'Customers Directory')}
                  </button>
                  <button
                    type="button"
                    className={sidebarTab === 'suppliers' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('suppliers')}
                  >
                    🚚 {t('dashboard.nav.suppliers_ledger', 'Suppliers Ledger')}
                  </button>
                </div>

                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.transactions', 'Transactions')}</span>
                  <button
                    type="button"
                    className={sidebarTab === 'sales' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('sales')}
                  >
                    🧾 {t('dashboard.nav.sales_invoices', 'Sales Invoices')}
                  </button>
                  <button
                    type="button"
                    className={sidebarTab === 'purchases' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('purchases')}
                  >
                    🛒 {t('dashboard.nav.purchase_bills', 'Purchase Bills')}
                  </button>
                  <button
                    type="button"
                    className={sidebarTab === 'expenses' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('expenses')}
                  >
                    💸 {t('dashboard.nav.expenses_registry', 'Expenses Registry')}
                  </button>
                </div>

                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.tools', 'Data Tools')}</span>
                  <button
                    type="button"
                    className={sidebarTab === 'import' ? 'sub-active' : ''}
                    onClick={() => handleSubItemClick('import')}
                  >
                    📂 {t('dashboard.nav.import_hub', 'Import Hub')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Group 3: Reports */}
        <div
          className="dp-nav-hover-wrapper"
          onMouseEnter={() => setActiveHover('reports')}
          onMouseLeave={() => setActiveHover(null)}
        >
          <button
            type="button"
            className={`dp-navbar-tab-btn ${sidebarTab === 'reports' ? 'active' : ''}`}
            onClick={() => handleTabButtonClick('reports', 'reports')}
          >
            📊 {t('dashboard.nav.reports', 'Reports')} <span className="arrow">▼</span>
          </button>

          {activeHover === 'reports' && (
            <div className="dp-hover-dropdown animate-scale-in">
              <button
                type="button"
                className={sidebarTab === 'reports' ? 'sub-active' : ''}
                onClick={() => handleSubItemClick('reports')}
              >
                📊 {t('dashboard.nav.business_snapshot_reports', 'GST & Financial Snapshot')}
              </button>
            </div>
          )}
        </div>

        {/* Group 4: Settings */}
        <div
          className="dp-nav-hover-wrapper"
          onMouseEnter={() => setActiveHover('settings')}
          onMouseLeave={() => setActiveHover(null)}
        >
          <button
            type="button"
            className={`dp-navbar-tab-btn ${sidebarTab === 'settings' ? 'active' : ''}`}
            onClick={() => handleTabButtonClick('settings', 'settings')}
          >
            ⚙️ {t('dashboard.nav.settings', 'Settings')} <span className="arrow">▼</span>
          </button>

          {activeHover === 'settings' && (
            <div className="dp-hover-dropdown animate-scale-in">
              <button
                type="button"
                className={sidebarTab === 'settings' ? 'sub-active' : ''}
                onClick={() => handleSubItemClick('settings')}
              >
                ⚙️ {t('dashboard.nav.business_settings', 'Business & Profile Settings')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
