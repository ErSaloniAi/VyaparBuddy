import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../api/authService';
import { setupStatusService } from '../../services/setupStatusService';
import { dashboardService } from '../../services/dashboardService';
import { syncService } from '../../services/syncService';

// Sub-components
import TodayView from './TodayView';
import LedgersView from './LedgersView';
import ReportsView from './ReportsView';
import ImportHub from './ImportHub';
import DashboardDrawers from './DashboardDrawers';
import SettingsView from './SettingsView';
import './DashboardPage.css';

// ─── Sidebar Config ───────────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Today', icon: '🏠' },
  { id: 'sales', label: 'Sales', icon: '🧾' },
  { id: 'purchases', label: 'Purchases', icon: '🛒' },
  { id: 'products', label: 'Products', icon: '📦' },
  { id: 'customers', label: 'Customers', icon: '👥' },
  { id: 'suppliers', label: 'Suppliers', icon: '🚚' },
  { id: 'expenses', label: 'Expenses', icon: '💸' },
  { id: 'reports', label: 'BI Reports', icon: '📈' },
  { id: 'import', label: 'Import Hub', icon: '📂' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

function getGreeting(name) {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `${greet}, ${name}! 👋`;
}

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

export default function DashboardPage() {
  const navigate = useNavigate();

  const [user, setUser]                   = useState({});
  const [businessName, setBusinessName]   = useState('My Business');
  const [setupStatus, setSetupStatus]     = useState(null);
  const [todayStats, setTodayStats]       = useState({});
  const [todayEntries, setTodayEntries]   = useState([]);
  const [tasks, setTasks]                 = useState([]);
  const [activeDrawer, setActiveDrawer]   = useState(null);
  const [toast, setToast]                 = useState('');
  const [sidebarTab, setSidebarTab]       = useState('dashboard');
  const [importSkipped, setImportSkipped] = useState(false);
  const [setupBannerDismissed, setSetupBannerDismissed] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // ─── Boot ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const currentUser = authService.getStoredUser() || {};
    setUser(currentUser);

    const draft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
    const bName = draft.data?.businessName || currentUser.business_name || 'My Business';
    setBusinessName(bName);

    const skipped = localStorage.getItem('vyaparbuddy_import_skipped') === 'true';
    setImportSkipped(skipped);
    const bannerDismissed = localStorage.getItem('vyaparbuddy_setup_banner_dismissed') === 'true';
    setSetupBannerDismissed(bannerDismissed);

    // Sync localStorage state with actual PostgreSQL backend on dashboard load
    syncService.syncFromBackend().then((success) => {
      if (!success && !authService.isAuthenticated()) {
        navigate('/login', { replace: true });
      } else {
        refreshData();
      }
    });
  }, []);

  const refreshData = () => {
    setTodayStats(dashboardService.getTodayStats());
    setTodayEntries(dashboardService.getTodayEntries());
    setTasks(dashboardService.getTasks());
    setSetupStatus(setupStatusService.getSetupStatus());
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
    refreshData();
  };

  const handleDeleteEntry = (id) => {
    if (window.confirm('Delete this transaction?')) {
      dashboardService.deleteEntry(id);
      showToast('Transaction deleted.');
    }
  };

  const handleCompleteTask = (id, title) => {
    dashboardService.deleteTask(id);
    showToast(`✓ "${title}" marked complete`);
  };

  const dismissSetupBanner = () => {
    localStorage.setItem('vyaparbuddy_setup_banner_dismissed', 'true');
    setSetupBannerDismissed(true);
  };

  const renderTabContent = () => {
    switch (sidebarTab) {
      case 'dashboard':
        return (
          <TodayView
            todayStats={todayStats}
            todayEntries={todayEntries}
            tasks={tasks}
            handleCompleteTask={handleCompleteTask}
            handleDeleteEntry={handleDeleteEntry}
            setActiveDrawer={setActiveDrawer}
            navigate={navigate}
            user={user}
            setSidebarTab={setSidebarTab}
          />
        );
      case 'reports':
        return <ReportsView />;
      case 'import':
        return (
          <ImportHub
            onImportSuccess={(msg) => {
              showToast(msg);
              setSidebarTab('dashboard');
            }}
          />
        );
      case 'sales':
      case 'purchases':
      case 'products':
      case 'customers':
      case 'suppliers':
      case 'expenses':
        return (
          <LedgersView
            tab={sidebarTab}
            onAddClick={setActiveDrawer}
            showToast={showToast}
          />
        );
      case 'settings':
        return (
          <SettingsView
            businessName={businessName}
            setBusinessName={setBusinessName}
            user={user}
            setUser={setUser}
            showToast={showToast}
            navigate={navigate}
          />
        );
      default:
        return <div>Tab not found</div>;
    }
  };

  return (
    <div className={`dp-shell ${sidebarCollapsed ? 'dp-shell--collapsed' : ''}`}>

      {/* ── 1. Sidebar ─────────────────────────────────────────────────────── */}
      <aside className="dp-sidebar" aria-label="Sidebar Navigation">
        <div className="dp-sidebar-top">
          <div className="dp-logo" onClick={() => setSidebarCollapsed(c => !c)}>
            <div className="dp-logo-mark">VB</div>
            {!sidebarCollapsed && <span className="dp-logo-wordmark">VyaparBuddy</span>}
          </div>

          <nav className="dp-nav" role="navigation" aria-label="Main Navigation">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.id}
                className={`dp-nav-item ${sidebarTab === item.id ? 'dp-nav-item--active' : ''}`}
                onClick={() => setSidebarTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <span className="dp-nav-icon">{item.icon}</span>
                {!sidebarCollapsed && <span className="dp-nav-label">{item.label}</span>}
              </button>
            ))}
          </nav>
        </div>

        <div className="dp-sidebar-bottom">
          <button
            className="dp-nav-item dp-signout-btn"
            onClick={() => { authService.logout(); navigate('/login'); }}
          >
            <span className="dp-nav-icon">🚪</span>
            {!sidebarCollapsed && <span className="dp-nav-label">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ── 2. Main Panel ──────────────────────────────────────────────────── */}
      <div className="dp-main">

        {/* ─── Top Header Bar ─────────────────────────────────────────────── */}
        <header className="dp-topbar">
          <div className="dp-topbar-left">
            <span className="dp-topbar-biz">{businessName}</span>
            <span className="dp-topbar-date">{todayLabel()}</span>
          </div>
          <div className="dp-topbar-right">
            <div className="dp-avatar-pill">
              <div className="dp-avatar">{(user.full_name || 'O').charAt(0).toUpperCase()}</div>
              <span className="dp-avatar-name">{user.full_name?.split(' ')[0] || 'Owner'}</span>
            </div>
          </div>
        </header>

        {/* ─── Scrollable Body ────────────────────────────────────────────── */}
        <main className="dp-body">

          {/* Toast */}
          {toast && (
            <div className="dp-toast animate-slide-up">
              <span className="dp-toast-icon">✓</span>
              <span>{toast}</span>
            </div>
          )}

          {/* ── Welcome Row (Only render on Dashboard tab) ─────────────────── */}
          {sidebarTab === 'dashboard' && (
            <div className="dp-welcome-row">
              <div>
                <h1 className="dp-greeting">{getGreeting(user.full_name?.split(' ')[0] || 'Owner')}</h1>
                <p className="dp-greeting-sub">
                  Your SME cash flow looks healthy. Tap BI Reports to view deep analytics.
                </p>
              </div>
            </div>
          )}

          {/* ── Setup Nudge Banner (Only render on Dashboard tab) ───────────── */}
          {sidebarTab === 'dashboard' && importSkipped && !setupBannerDismissed && (
            <div className="dp-nudge-banner animate-fade-in">
              <div className="dp-nudge-banner__icon">🚀</div>
              <div className="dp-nudge-banner__body">
                <strong>You skipped importing old data</strong> — that's totally fine!
                Add products &amp; customers as you go, or import sheets from the Import Hub link on the sidebar.
              </div>
              <div className="dp-nudge-banner__actions">
                <button className="dp-nudge-btn dp-nudge-btn--outline" onClick={() => setSidebarTab('import')}>
                  Go to Import Hub
                </button>
                <button className="dp-nudge-btn dp-nudge-btn--ghost" onClick={dismissSetupBanner}>
                  Got it
                </button>
              </div>
            </div>
          )}

          {/* Render Tab Contents */}
          {renderTabContent()}

        </main>
      </div>

      {/* ── Sliding Drawers ──────────────────────────────────────────────────── */}
      <DashboardDrawers
        activeDrawer={activeDrawer}
        onClose={() => setActiveDrawer(null)}
        onSuccess={showToast}
      />
    </div>
  );
}
