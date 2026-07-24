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
  const [activeHover, setActiveHover] = useState(null); // 'today', 'reports', 'operations'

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
    <div>
      {/* ── Desktop Horizontal Hover Navbar ── */}
      <div className="dp-desktop-navbar">
        
        {/* Tab 1: Today */}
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
            📅 {t('dashboard.nav.today', 'Today')} <span className="arrow">▼</span>
          </button>
          
          {activeHover === 'today' && (
            <div className="dp-hover-dropdown animate-scale-in">
              <button type="button" onClick={() => handleSubItemClick('dashboard')}>
                🏠 {t('dashboard.nav.status_overview', 'Status Overview')}
              </button>
              <button type="button" onClick={() => handleSubItemClick('entry')}>
                📝 {t('dashboard.nav.enter_today_data', "Enter Today's Data")}
              </button>
            </div>
          )}
        </div>

        {/* Tab 2: Reports */}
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
              <button type="button" onClick={() => handleSubItemClick('reports')}>
                📊 {t('dashboard.nav.business_snapshot_reports', 'Business Snapshot Reports')}
              </button>
            </div>
          )}
        </div>

        {/* Tab 3: Operations */}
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
            🛠️ {t('dashboard.nav.operations', 'Operations')} <span className="arrow">▼</span>
          </button>
          
          {activeHover === 'operations' && (
            <div className="dp-hover-dropdown dp-hover-dropdown--wide animate-scale-in">
              <div className="dp-dropdown-grid">
                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.ledgers', 'Ledgers')}</span>
                  <button type="button" onClick={() => handleSubItemClick('products')}>📦 {t('dashboard.nav.products_ledger', 'Products Ledger')}</button>
                  <button type="button" onClick={() => handleSubItemClick('customers')}>👥 {t('dashboard.nav.customers_list', 'Customers List')}</button>
                  <button type="button" onClick={() => handleSubItemClick('suppliers')}>🚚 {t('dashboard.nav.suppliers_ledger', 'Suppliers Ledger')}</button>
                </div>
                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.transactions', 'Transactions')}</span>
                  <button type="button" onClick={() => handleSubItemClick('sales')}>🧾 {t('dashboard.nav.sales_invoices', 'Sales Invoices')}</button>
                  <button type="button" onClick={() => handleSubItemClick('purchases')}>🛒 {t('dashboard.nav.purchase_bills', 'Purchase Bills')}</button>
                  <button type="button" onClick={() => handleSubItemClick('expenses')}>💸 {t('dashboard.nav.expenses_registry', 'Expenses Registry')}</button>
                </div>
                <div className="dp-grid-col">
                  <span className="col-header">{t('dashboard.nav.tools', 'Tools')}</span>
                  <button type="button" onClick={() => handleSubItemClick('import')}>📂 {t('dashboard.nav.import_hub', 'Import Hub')}</button>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── Mobile Bottom Tab Bar ── */}
      <nav className="dp-mobile-bottom-nav">
        <button
          className={`dp-mobile-nav-item ${sidebarTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setSidebarTab('dashboard')}
        >
          <span className="dp-mobile-nav-item__icon">🏠</span>
          <span className="dp-mobile-nav-item__label">{t('dashboard.nav.today', 'Today')}</span>
        </button>

        <button
          className={`dp-mobile-nav-item ${sidebarTab === 'entry' ? 'active' : ''}`}
          onClick={() => setSidebarTab('entry')}
        >
          <span className="dp-mobile-nav-item__icon">📝</span>
          <span className="dp-mobile-nav-item__label">{t('dashboard.nav.entry', 'Entry')}</span>
        </button>

        <button
          className={`dp-mobile-nav-item ${sidebarTab === 'reports' ? 'active' : ''}`}
          onClick={() => setSidebarTab('reports')}
        >
          <span className="dp-mobile-nav-item__icon">📊</span>
          <span className="dp-mobile-nav-item__label">{t('dashboard.nav.reports', 'Reports')}</span>
        </button>

        <button
          className={`dp-mobile-nav-item ${['products', 'customers', 'suppliers', 'sales', 'purchases', 'expenses', 'import'].includes(sidebarTab) ? 'active' : ''}`}
          onClick={() => setSidebarTab('products')}
        >
          <span className="dp-mobile-nav-item__icon">📦</span>
          <span className="dp-mobile-nav-item__label">{t('dashboard.nav.ops', 'Ops')}</span>
        </button>

        <button
          className={`dp-mobile-nav-item ${sidebarTab === 'settings' ? 'active' : ''}`}
          onClick={() => setSidebarTab('settings')}
        >
          <span className="dp-mobile-nav-item__icon">⚙️</span>
          <span className="dp-mobile-nav-item__label">{t('dashboard.nav.settings', 'Settings')}</span>
        </button>
      </nav>
    </div>
  );
}
