/**
 * VyaparBuddy — Setup Status Service
 *
 * Consolidates configuration status from all setup steps.
 * Provides functions to determine next redirect path, check completeness,
 * and calculate the overall setup percentage.
 */

import { manualDataService } from './manualDataService';
import { preferencesService } from './preferencesService';

const OVERALL_SETUP_COMPLETED_KEY = 'vyaparbuddy_setup_completed_flag';

// ─── Status Object Generator ────────────────────────────────────────────────

function getSetupStatus() {
  const localDraft = JSON.parse(localStorage.getItem('vyaparbuddy_onboarding_draft') || '{}');
  const onboardingData = localDraft.data || {};

  // Check manual modules
  const manualStatuses = manualDataService.getStatuses();
  const productsCount = manualDataService.getRecords('products').length;
  const customersCount = manualDataService.getRecords('customers').length;
  const suppliersCount = manualDataService.getRecords('suppliers').length;

  // Check preferences
  const financials = preferencesService.getFinancials();
  const aiPrefs = preferencesService.getAiPrefs();
  const notifications = preferencesService.getNotifications();

  const storedUser = JSON.parse(localStorage.getItem('vyaparbuddy_user') || '{}');
  const storedBusinessName = storedUser?.business_name || (storedUser?.businesses && storedUser.businesses[0]?.name);

  // Step Completion Definitions
  const infoCompleted = Boolean(onboardingData.businessName || storedBusinessName);
  const typeCompleted = Boolean(onboardingData.businessType || storedUser?.business_type);
  const draftConfig = typeCompleted && Object.keys(onboardingData.config || {}).length > 0;
  const configCompleted = Boolean(draftConfig || storedUser?.business_type);
  
  // Data import is marked complete if user imported data OR explicitly skipped
  const importCompleted = localStorage.getItem('vyaparbuddy_imported_products') !== null ||
                          localStorage.getItem('vyaparbuddy_imported_customers') !== null ||
                          localStorage.getItem('vyaparbuddy_import_skipped') === 'true' ||
                          manualStatuses.products !== 'not_started';


  // Manual data entry is complete if critical modules (Products, Customers, Suppliers) are done or skipped
  const manualCompleted = (productsCount > 0 || manualStatuses.products === 'skipped') &&
                          (customersCount > 0 || manualStatuses.customers === 'skipped') &&
                          (suppliersCount > 0 || manualStatuses.suppliers === 'skipped');

  const financialsCompleted = Boolean(financials.openingCash || financials.bankBalance || financials.upiBalance);
  const aiCompleted = aiPrefs.helpAreas && aiPrefs.helpAreas.length > 0;
  const notificationsCompleted = Boolean(notifications.dailyReportTime);

  // Compile Checklist items
  const checklist = [
    { key: 'info', label: 'Business Information', completed: infoCompleted, path: '/onboarding' },
    { key: 'type', label: 'Business Type', completed: typeCompleted, path: '/onboarding' },
    { key: 'config', label: 'Business Configuration', completed: configCompleted, path: '/onboarding' },
    { key: 'import', label: 'Import Products / Customers', completed: importCompleted, path: '/onboarding/import' },
    { key: 'manual', label: 'Manual Setup (Products, Customers, Suppliers)', completed: manualCompleted, path: '/onboarding/build' },
    { key: 'financials', label: 'Financial Setup', completed: financialsCompleted, path: '/onboarding/preferences' },
    { key: 'ai', label: 'AI Preferences', completed: aiCompleted, path: '/onboarding/preferences' },
    { key: 'notifications', label: 'Notifications', completed: notificationsCompleted, path: '/onboarding/preferences' },
  ];

  const totalModules = checklist.length;
  const completedModules = checklist.filter((item) => item.completed).length;
  const percentage = Math.round((completedModules / totalModules) * 100);

  // Setup is overall complete if user reached finish page or explicitly flagged setup complete
  const isFlaggedComplete = localStorage.getItem(OVERALL_SETUP_COMPLETED_KEY) === 'true';
  const setupCompleted = isFlaggedComplete;

  // Determine the exact route where setup was suspended
  let nextStepPath = '/onboarding'; // default starting point
  if (!infoCompleted || !typeCompleted || !configCompleted) {
    nextStepPath = '/onboarding';
  } else if (!importCompleted && !manualCompleted) {
    nextStepPath = '/onboarding/import';
  } else if (!manualCompleted) {
    nextStepPath = '/onboarding/build';
  } else if (!financialsCompleted || !aiCompleted || !notificationsCompleted) {
    nextStepPath = '/onboarding/preferences';
  } else {
    nextStepPath = '/onboarding/complete';
  }

  return {
    businessInfoCompleted: infoCompleted,
    businessTypeCompleted: typeCompleted,
    businessConfigCompleted: configCompleted,
    dataImportCompleted: importCompleted,
    manualDataEntryCompleted: manualCompleted,
    financialSetupCompleted: financialsCompleted,
    aiPreferencesCompleted: aiCompleted,
    notificationPreferencesCompleted: notificationsCompleted,
    overallSetupPercentage: percentage,
    checklist,
    nextStepPath,
    setupCompleted,
  };
}

function markSetupComplete() {
  localStorage.setItem(OVERALL_SETUP_COMPLETED_KEY, 'true');
}

function resetSetupProgress() {
  localStorage.removeItem(OVERALL_SETUP_COMPLETED_KEY);
  localStorage.removeItem('vyaparbuddy_onboarding_draft');
  localStorage.removeItem('vyaparbuddy_imported_products');
  localStorage.removeItem('vyaparbuddy_imported_customers');
  localStorage.removeItem('vyaparbuddy_import_skipped');
  manualDataService.resetAll();
}

export const setupStatusService = {
  getSetupStatus,
  markSetupComplete,
  resetSetupProgress,
};
