import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { manualDataService } from '../../services/manualDataService';
import { preferencesService } from '../../services/preferencesService';
import './WelcomeModal.css';

export default function WelcomeModal() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [checklist, setChecklist] = useState([]);

  useEffect(() => {
    // Check if the welcome modal should be shown
    const showModal = localStorage.getItem('vyaparbuddy_show_welcome_modal');
    if (showModal === 'true') {
      setIsOpen(true);
      buildChecklist();
    }
  }, []);

  const buildChecklist = () => {
    const statuses = manualDataService.getStatuses();
    const products = manualDataService.getRecords('products');
    const customers = manualDataService.getRecords('customers');
    const suppliers = manualDataService.getRecords('suppliers');
    const employees = manualDataService.getRecords('employees');
    const financials = preferencesService.getFinancials();

    const list = [
      { id: 'business_info', label: 'Set Business Info', completed: true, path: '/dashboard?tab=settings' },
      { id: 'products', label: 'Add Products', completed: products.length > 0 || statuses.products === 'skipped', path: '/dashboard?tab=products' },
      { id: 'customers', label: 'Add Customers', completed: customers.length > 0 || statuses.customers === 'skipped', path: '/dashboard?tab=customers' },
      { id: 'suppliers', label: 'Add Suppliers', completed: suppliers.length > 0 || statuses.suppliers === 'skipped', path: '/dashboard?tab=suppliers' },
      { id: 'employees', label: 'Add Employees', completed: employees.length > 0 || statuses.employees === 'skipped', path: '/dashboard?tab=settings' },
      { id: 'financials', label: 'Configure Financial Balances', completed: Boolean(financials.openingCash || financials.bankBalance || financials.upiBalance), path: '/dashboard?tab=settings' },
    ];

    setChecklist(list);
  };

  const handleClose = () => {
    localStorage.removeItem('vyaparbuddy_show_welcome_modal');
    setIsOpen(false);
  };

  const handleAction = (actionPath) => {
    localStorage.removeItem('vyaparbuddy_show_welcome_modal');
    setIsOpen(false);
    navigate(actionPath);
  };

  if (!isOpen) return null;

  const incompleteCount = checklist.filter((c) => !c.completed).length;

  return (
    <div className="ob-modal-overlay ob-welcome-modal-overlay">
      <div className="ob-modal ob-welcome-modal animate-scale-in">
        {/* Header */}
        <div className="ob-welcome-modal__header">
          <div className="ob-welcome-brand">
            <span>VB</span>
            VyaparBuddy AI
          </div>
          <button className="ob-welcome-modal__close" onClick={handleClose} aria-label="Close modal">✕</button>
        </div>

        <div className="ob-welcome-modal__body">
          {/* AI greeting banner */}
          <div className="ob-welcome-ai-banner">
            <div className="ob-welcome-ai-avatar">🤖</div>
            <div className="ob-welcome-ai-text">
              <h4>Welcome to your new operating system!</h4>
              <p>
                Hello! I am your VyaparBuddy AI Assistant. I have configured your modules and dashboard widgets. Here is your startup cockpit report.
              </p>
            </div>
          </div>

          <div className="ob-welcome-grid">
            {/* Left Column: Suggested Tasks & Quick Actions */}
            <div className="ob-welcome-actions-sec">
              <h4 className="ob-welcome-sec-title">💡 Today's Suggested Actions</h4>
              
              <div className="ob-welcome-quick-actions">
                <button
                  type="button"
                  className="ob-welcome-action-card"
                  onClick={() => handleAction('/dashboard?tab=products')}
                >
                  <span className="ob-welcome-action-icon">📦</span>
                  <span className="ob-welcome-action-label">Add Product</span>
                </button>

                <button
                  type="button"
                  className="ob-welcome-action-card"
                  onClick={() => alert('Sale invoices will be available in the main dashboard sales module.')}
                >
                  <span className="ob-welcome-action-icon">🧾</span>
                  <span className="ob-welcome-action-label">Create Sale</span>
                </button>

                <button
                  type="button"
                  className="ob-welcome-action-card"
                  onClick={() => handleAction('/dashboard?tab=customers')}
                >
                  <span className="ob-welcome-action-icon">👥</span>
                  <span className="ob-welcome-action-label">Add Customer</span>
                </button>

                <button
                  type="button"
                  className="ob-welcome-action-card"
                  onClick={() => handleAction('/dashboard?tab=expenses')}
                >
                  <span className="ob-welcome-action-icon">💸</span>
                  <span className="ob-welcome-action-label">Record Expense</span>
                </button>

                <button
                  type="button"
                  className="ob-welcome-action-card"
                  onClick={() => handleAction('/dashboard?tab=import')}
                >
                  <span className="ob-welcome-action-icon">📤</span>
                  <span className="ob-welcome-action-label">Import More Data</span>
                </button>

                <button
                  type="button"
                  className="ob-welcome-action-card ob-welcome-action-card--ai"
                  onClick={() => alert('AI assistant chatbot integration is coming soon!')}
                >
                  <span className="ob-welcome-action-icon">💬</span>
                  <span className="ob-welcome-action-label">Ask AI</span>
                </button>
              </div>
            </div>

            {/* Right Column: Setup Checklist */}
            <div className="ob-welcome-checklist-sec">
              <h4 className="ob-welcome-sec-title">
                📋 Workspace Setup Checklist
                {incompleteCount > 0 && <span className="ob-checklist-pending-badge">{incompleteCount} Pending</span>}
              </h4>

              <div className="ob-welcome-checklist">
                {checklist.map((item) => (
                  <button
                    key={item.id}
                    className={`ob-checklist-item ${item.completed ? 'ob-checklist-item--completed' : ''}`}
                    onClick={() => handleAction(item.path)}
                    disabled={item.completed}
                  >
                    <span className="ob-checklist-checkbox">
                      {item.completed ? (
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L4.5 8.5L10 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        '○'
                      )}
                    </span>
                    <span className="ob-checklist-label">{item.label}</span>
                    {!item.completed && <span className="ob-checklist-action-arrow">→</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="ob-welcome-modal__footer">
          <button className="ob-btn ob-btn--primary" onClick={handleClose}>
            Go to My Cockpit Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
