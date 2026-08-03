import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
import ContextualNav from './ContextualNav';
import GlobalSearchBar from './GlobalSearchBar';
import TodayEntryForm from './TodayEntryForm';

import ConfirmDialog from '../common/ConfirmDialog';
import { ToastContainer } from '../common/Toast';
import MobileBottomNav from './MobileBottomNav';
import Logo from '../common/Logo';
import luxuryBgImg from '../../assets/luxury_background.png';
import './DashboardPage.css';
import AiChatboard from './AiChatboard';


export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser]                   = useState({});
  const [businessName, setBusinessName]   = useState('My Business');
  const [setupStatus, setSetupStatus]     = useState(null);
  const [todayStats, setTodayStats]       = useState({});
  const [todayEntries, setTodayEntries]   = useState([]);
  const [tasks, setTasks]                 = useState([]);
  const [activeDrawer, setActiveDrawer]   = useState(null);
  const [toast, setToast]                 = useState('');
  const [toasts, setToasts]               = useState([]);
  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    variant: 'danger',
    onConfirm: () => {},
  });
  const [sidebarTab, setSidebarTab]       = useState('dashboard');
  const [importSkipped, setImportSkipped] = useState(false);
  const [setupBannerDismissed, setSetupBannerDismissed] = useState(false);
  const [isWorkspaceOpen, setIsWorkspaceOpen]   = useState(false);
  const [isProfileOpen, setIsProfileOpen]       = useState(false);
  const [langTick, setLangTick]                 = useState(0);

  // Dynamic greeting generator
  const getGreeting = (name) => {
    const h = new Date().getHours();
    if (h < 12) return t('today.greeting_morning', { name: name || 'Owner' });
    if (h < 17) return t('today.greeting_afternoon', { name: name || 'Owner' });
    return t('today.greeting_evening', { name: name || 'Owner' });
  };

  const todayLabel = () => {
    const lang = i18n.language || 'en';
    const localeCode = lang.startsWith('hi') ? 'hi-IN' : lang.startsWith('gu') ? 'gu-IN' : 'en-IN';
    return new Date().toLocaleDateString(localeCode, {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  };

  // Sync tab with URL parameter
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setSidebarTab(tabParam);
    }
  }, [location.search]);

  // Handle global language changes
  useEffect(() => {
    const handleLangChange = () => {
      setLangTick((prev) => prev + 1);
    };
    window.addEventListener('vyaparbuddy_lang_changed', handleLangChange);
    return () => window.removeEventListener('vyaparbuddy_lang_changed', handleLangChange);
  }, []);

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

  const addToast = (msg, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message: msg, type, duration }]);
  };

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = (msg, type = 'success') => {
    addToast(msg, type);
    refreshData();
  };

  const openConfirm = ({ title, message, variant = 'danger', onConfirm }) => {
    setConfirmConfig({
      isOpen: true,
      title,
      message,
      variant,
      onConfirm: () => {
        onConfirm();
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleDeleteEntry = (id) => {
    openConfirm({
      title: 'Delete Transaction?',
      message: 'Are you sure you want to delete this transaction record? This action cannot be undone.',
      variant: 'danger',
      onConfirm: () => {
        dashboardService.deleteEntry(id);
        addToast('Transaction deleted successfully.', 'success');
      },
    });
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
        return <ReportsView initialReport="daily_gst" />;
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
      case 'entry':
        return (
          <TodayEntryForm
            onCancel={() => setSidebarTab('dashboard')}
            onSuccess={(msg) => {
              showToast(msg);
              setSidebarTab('dashboard');
            }}
          />
        );
      default:
        return <div>Tab not found</div>;
    }
  };

  // ─── Keyboard Shortcuts ───────────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.tagName === 'SELECT' ||
        activeEl.isContentEditable
      );

      if (e.key === 'Escape') {
        setActiveDrawer(null);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        document.getElementById('global-search-input')?.focus();
        return;
      }

      if (isTyping) return;

      const key = e.key.toLowerCase();
      if (key === 'n') { e.preventDefault(); setActiveDrawer('sale'); }
      else if (key === 'p') { e.preventDefault(); setActiveDrawer('purchase'); }
      else if (key === 'e') { e.preventDefault(); setActiveDrawer('expense'); }
      else if (key === 'i') { e.preventDefault(); setSidebarTab('products'); }
      else if (key === 'c') { e.preventDefault(); setSidebarTab('customers'); }
      else if (key === 's') { e.preventDefault(); setSidebarTab('suppliers'); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const setupProgressPct = setupStatus ? setupStatus.overallSetupPercentage : 0;

  return (
    <div className={`dp-shell dp-shell--no-sidebar ${sidebarTab === 'entry' ? 'dp-shell--immersive' : ''}`}>

      {/* ── Context-Aware Navigation (Desktop & Mobile) ── */}
      {sidebarTab !== 'entry' && (
        <ContextualNav
          sidebarTab={sidebarTab}
          setSidebarTab={setSidebarTab}
          setupProgressPct={setupProgressPct}
          onSignOut={() => {
            authService.logout();
            navigate('/login');
          }}
          user={user}
        />
      )}

      {/* ── Main Panel ── */}
      <div
        className="dp-main"
        style={{
          paddingBottom: sidebarTab === 'entry' ? 0 : '80px',
        }}
      >
        {/* HomePage Theme Background Layer (Aurora Mesh & Sweep) */}
        <div className="dp-homepage-bg-layer" aria-hidden="true" />
        <div className="dp-aurora-sweep" aria-hidden="true" />

        {/* Animated Drifting Mesh Blobs (matching HomePage) */}
        <div className="dp-mesh-blobs" aria-hidden="true">
          <div className="dp-blob dp-blob--1" />
          <div className="dp-blob dp-blob--2" />
          <div className="dp-blob dp-blob--3" />
          <div className="dp-blob dp-blob--4" />
        </div>

        {/* Noise Texture Overlay */}
        <div className="dp-noise-overlay" aria-hidden="true" />

        {/* Global Floating Particles (Matching HomePage theme) */}
        <div className="dp-particles" aria-hidden="true">
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
          <div className="dp-particle" />
        </div>



        {/* Top Header Bar - hidden in immersive entry mode */}
        {sidebarTab !== 'entry' && (
          <header className="dp-topbar">
            {/* Logo and Workspace Switcher */}
            <div className="dp-topbar-left">
              <div className="dp-brand-box">
                <Logo
                  size="sm"
                  variant="gradient"
                  showText={false}
                  clickable
                  onClick={() => setSidebarTab('dashboard')}
                />
                <div className="dp-workspace-switcher" onClick={() => setIsWorkspaceOpen(!isWorkspaceOpen)}>
                  <div className="dp-workspace-info">
                    <span className="dp-workspace-name">{businessName}</span>
                    <span className="dp-workspace-tag">{t('dashboard.header.primary_workspace', 'Primary Workspace')}</span>
                  </div>
                  <span className="dp-switcher-chevron">▼</span>
                  
                  {isWorkspaceOpen && (
                    <div className="dp-switcher-dropdown animate-scale-in">
                      <div className="dp-dropdown-header">{t('dashboard.header.workspaces', 'Workspaces')}</div>
                      <button type="button" className="dp-dropdown-item active">
                        🏢 {businessName} <span className="active-dot">●</span>
                      </button>
                      <button type="button" className="dp-dropdown-item" onClick={() => addToast(t('dashboard.header.multi_workspace_notice', 'Multiple workspaces is a premium enterprise feature.'), 'info')}>
                        🏢 Secondary Retail Shop
                      </button>
                      <div className="dp-dropdown-divider"></div>
                      <button type="button" className="dp-dropdown-item action" onClick={() => addToast(t('dashboard.header.workspace_wizard_notice', 'Workspace creation wizard coming soon.'), 'info')}>
                        ➕ {t('dashboard.header.create_workspace', 'Create Workspace')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Global Search */}
            <GlobalSearchBar
              setSidebarTab={setSidebarTab}
              setActiveDrawer={setActiveDrawer}
              navigate={navigate}
            />


            {/* Notification and Profile controls */}
            <div className="dp-topbar-right">
              <div className="dp-header-greeting-box">
                <span className="dp-header-greeting">{getGreeting(user.full_name?.split(' ')[0] || 'Owner')}</span>
                <span className="dp-header-date">{todayLabel()}</span>
              </div>

              {/* Language Switcher Pill */}
              <div style={{ display: 'flex', gap: '4px', background: 'rgba(30, 41, 59, 0.6)', padding: '4px 6px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)', backdropFilter: 'blur(8px)' }}>
                {['en', 'hi', 'gu'].map((lng) => {
                  const isSelected = (i18n.language || 'en').startsWith(lng);
                  return (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => authService.updateUserLanguage(lng)}
                      style={{
                        background: isSelected ? 'linear-gradient(135deg, #A855F7, #9333EA)' : 'transparent',
                        color: isSelected ? '#ffffff' : '#94A3B8',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 180ms ease'
                      }}
                    >
                      {lng === 'en' ? 'English' : lng === 'hi' ? 'हिंदी' : 'ગુજરાતી'}
                    </button>
                  );
                })}
              </div>

              {/* Notification Bell */}
              <button 
                type="button" 
                className="dp-notification-bell" 
                onClick={() => addToast(t('dashboard.header.notifications_toast', 'You have 2 pending system notifications.'), 'info')}
                title={t('dashboard.header.notifications', 'Notifications')}
              >
                🔔
                <span className="dp-bell-badge">2</span>
              </button>

              {/* Profile Menu Dropdown */}
              <div className="dp-profile-menu-container">
                <div className="dp-avatar-pill" onClick={() => setIsProfileOpen(!isProfileOpen)}>
                  <div className="dp-avatar">{(user.full_name || 'O').charAt(0).toUpperCase()}</div>
                  <span className="dp-avatar-name">{user.full_name?.split(' ')[0] || 'Owner'}</span>
                  <span className="dp-profile-chevron">▼</span>
                </div>

                {isProfileOpen && (
                  <div className="dp-profile-dropdown animate-scale-in">
                    <div className="dp-profile-dropdown-header">
                      <strong>{user.full_name || 'Owner'}</strong>
                      <span>{user.email || 'owner@vyaparbuddy.com'}</span>
                    </div>
                    <div className="dp-dropdown-divider"></div>
                    <button type="button" className="dp-dropdown-item" onClick={() => { setIsProfileOpen(false); setSidebarTab('settings'); }}>
                      ⚙️ {t('dashboard.header.account_settings', 'Account Settings')}
                    </button>
                    <button type="button" className="dp-dropdown-item" onClick={() => { setIsProfileOpen(false); setSidebarTab('settings'); }}>
                      🔧 {t('dashboard.header.preferences', 'Preferences')}
                    </button>
                    <div className="dp-dropdown-divider"></div>
                    <button
                      type="button"
                      className="dp-dropdown-item text-danger"
                      onClick={() => { authService.logout(); navigate('/login'); }}
                    >
                      🚪 {t('dashboard.header.sign_out', 'Sign Out')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Scrollable Body */}
        <main className={`dp-body ${sidebarTab === 'entry' ? 'dp-body--immersive' : ''}`}>
          {/* Toast */}
          {toast && (
            <div className="dp-toast animate-slide-up">
              <span className="dp-toast-icon">✓</span>
              <span>{toast}</span>
            </div>
          )}



          {/* Setup Nudge Banner */}
          {sidebarTab === 'dashboard' && importSkipped && !setupBannerDismissed && (
            <div className="dp-nudge-banner animate-fade-in">
              <div className="dp-nudge-banner__icon">🚀</div>
              <div className="dp-nudge-banner__body">
                <strong>You skipped importing old data</strong> — that's totally fine!
                Add products &amp; customers as you go, or import sheets from the Import Hub.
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

      {/* ── Mobile Bottom Navigation Bar & FAB (+) ── */}
      <MobileBottomNav
        activeTab={sidebarTab}
        onSelectTab={(tabKey) => {
          if (tabKey === 'today') setSidebarTab('dashboard');
          else setSidebarTab(tabKey);
        }}
        onOpenFab={() => openDrawer('invoice')}
      />


      {/* ── Sliding Drawers ──────────────────────────────────────────────────── */}

      <DashboardDrawers
        activeDrawer={activeDrawer}
        onClose={() => setActiveDrawer(null)}
        onSuccess={showToast}
      />

      {/* ── Toast Notifications & Confirm Dialog ── */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
