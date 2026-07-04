import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Package,
  Receipt,
  Users,
  FileText,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Sparkles,
  Info,
} from 'lucide-react';
import './dashboardpage.css';

import { authService } from '../api/authService';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState('products');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // --- RAW DATA STORAGE STATES FOR VYAPARBUDDY ENGINE ---
  
  // 1. Available Products & Catalog
  const [products, setProducts] = useState([
    { name: '', sku: '', purchase_price: '', selling_price: '', initial_stock: '', low_stock_threshold: '10' }
  ]);

  // 2. Mandatory Fixed Expenses & Overheads
  const [expenses, setExpenses] = useState([
    { category: 'Rent', description: '', amount: '', due_date: '' },
    { category: 'Electricity', description: '', amount: '', due_date: '' }
  ]);

  // 3. Employee Management Registry
  const [employees, setEmployees] = useState([
    { name: '', role: '', salary: '', joining_date: '' }
  ]);

  // 4. Pending Outstandings (Bills Payable & Orders Receivable)
  const [pendingBills, setPendingBills] = useState([
    { type: 'Receivable', party_name: '', amount: '', description: '', due_date: '' }
  ]);

  // --- COMPONENT HANDLERS ---
  const handleAddItem = (type) => {
    if (type === 'product') {
      setProducts([...products, { name: '', sku: '', purchase_price: '', selling_price: '', initial_stock: '', low_stock_threshold: '10' }]);
    } else if (type === 'expense') {
      setExpenses([...expenses, { category: 'Other', description: '', amount: '', due_date: '' }]);
    } else if (type === 'employee') {
      setEmployees([...employees, { name: '', role: '', salary: '', joining_date: '' }]);
    } else if (type === 'bill') {
      setPendingBills([...pendingBills, { type: 'Receivable', party_name: '', amount: '', description: '', due_date: '' }]);
    }
  };

  const handleRemoveItem = (type, index) => {
    if (type === 'product') setProducts(products.filter((_, i) => i !== index));
    if (type === 'expense') setExpenses(expenses.filter((_, i) => i !== index));
    if (type === 'employee') setEmployees(employees.filter((_, i) => i !== index));
    if (type === 'bill') setPendingBills(pendingBills.filter((_, i) => i !== index));
  };

  const handleInputChange = (type, index, field, value) => {
    const updateMap = {
      product: [products, setProducts],
      expense: [expenses, setExpenses],
      employee: [employees, setEmployees],
      bill: [pendingBills, setPendingBills]
    };
    const [state, setState] = updateMap[type];
    const updated = [...state];
    updated[index][field] = value;
    setState(updated);
  };

  // Final pipeline dispatch to backend & AI engine context initialization
  const handleFinalSubmission = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    const initializationPayload = {
      products: products.filter(p => p.name),
      fixed_expenses: expenses.filter(e => e.amount),
      employees: employees.filter(emp => emp.name),
      pending_ledgers: pendingBills.filter(b => b.party_name)
    };

    try {
      // This project currently has auth only. Prevent a “fake submit” loop by:
      // 1) storing the onboarding payload locally, and
      // 2) navigating to a stable “/dashboard” view state.
      // If later you add a real backend endpoint, replace this section with an API call.
      localStorage.setItem('vyaparbuddy_onboarding_payload', JSON.stringify(initializationPayload));

      setStatusMessage({
        type: 'success',
        text: 'Profile saved. Your dashboard is ready.'
      });

      // Don’t re-navigate to /dashboard from inside /dashboard; it can retrigger this UI.
      // Instead, stay on the same route and allow user to continue.
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Data validation failed. Please check entries.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepItems = [
    { id: 'products', label: 'Product Catalog', icon: Package, desc: 'Stock and SKU margins' },
    { id: 'expenses', label: 'Fixed Costs', icon: Receipt, desc: 'Mandatory monthly liabilities' },
    { id: 'employees', label: 'Staff Roster', icon: Users, desc: 'Salaries & payroll tracking' },
    { id: 'bills', label: 'Pending Ledgers', icon: FileText, desc: 'Bills payable & receivables' },
  ];

  return (
    <div className="dashboardpage min-h-screen bg-[#030712] text-gray-100 font-sans antialiased relative overflow-x-hidden">
      {/* Dynamic Ambient Background Glows mirroring project docs */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-600/5 rounded-full filter blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-purple-600/5 rounded-full filter blur-[120px] pointer-events-none" />

      {/* Main Container Header */}
      <header className="border-b border-gray-900 bg-gray-950/40 backdrop-blur-md sticky top-0 z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md shadow-indigo-500/10">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-wide">VyaparBuddy</h1>
              <span className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase block">Data Initialization Hub</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-indigo-950/30 border border-indigo-500/10 px-3 py-1.5 rounded-xl">
            <Sparkles className="h-3.5 w-3.5 text-purple-400 animate-pulse" />
            <span className="text-[11px] font-semibold text-gray-300">AI Context Builder Ready</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10">
        
        {/* --- LEFT SIDE NAVIGATION PROGRESS CARD --- */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-gray-900/20 border border-gray-800/80 rounded-2xl p-4 sticky top-24">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 px-2">Setup Progress</h3>
            <div className="space-y-1">
              {stepItems.map((step) => {
                const IconComponent = step.icon;
                const isActive = activeStep === step.id;
                return (
                  <button
                    key={step.id}
                    onClick={() => setActiveStep(step.id)}
                    className={`w-full flex items-center gap-3.5 p-3 rounded-xl transition-all duration-150 border text-left
                      ${isActive 
                        ? 'bg-indigo-600/15 border-indigo-500/30 text-white shadow-inner' 
                        : 'bg-transparent border-transparent text-gray-400 hover:bg-gray-900/40 hover:text-gray-200'
                      }`}
                  >
                    <div className={`p-2 rounded-lg border ${isActive ? 'bg-indigo-500/10 border-indigo-400/20 text-indigo-400' : 'bg-gray-900/60 border-gray-800 text-gray-500'}`}>
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold block">{step.label}</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-0.5 leading-none">{step.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* AI Advisor Context Tip Box */}
            <div className="mt-6 p-3.5 bg-gradient-to-br from-indigo-950/40 to-purple-950/20 border border-indigo-500/10 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-indigo-400 text-[11px] font-bold">
                <Info className="h-3.5 w-3.5" />
                <span>Why is this required?</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-normal">
                This matrix forms the base framework for your automated daily, weekly, and monthly analytical reports.
              </p>
            </div>
          </div>
        </div>

        {/* --- RIGHT SIDE CENTRAL WORK BENCHFORM CONTAINER --- */}
        <div className="lg:col-span-3 space-y-6">
          
          {statusMessage.text && (
            <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-semibold border ${
              statusMessage.type === 'success' ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400' : 'bg-red-950/20 border-red-500/20 text-red-400'
            }`}>
              {statusMessage.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <span>{statusMessage.text}</span>
            </div>
          )}

<form onSubmit={handleFinalSubmission} className="dp-form bg-gray-900/10 border border-gray-800/80 rounded-2xl p-6 shadow-2xl relative">
            
            {/* TAB SECTION 1: AVAILABLE PRODUCT DATA INPUT */}
            {activeStep === 'products' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Initial Stock & Product Catalog</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Map every item to compute turnover performance ratios later.</p>
                </div>
                <div className="space-y-3">
                  {products.map((product, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-gray-900/30 border border-gray-800/60 rounded-xl items-end relative group">
                      <div className="sm:col-span-3">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Product Title</label>
                        <input type="text" value={product.name} placeholder="e.g. Hardcover Journal" onChange={(e) => handleInputChange('product', idx, 'name', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none transition" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">SKU / Code</label>
                        <input type="text" value={product.sku} placeholder="PRD-01" onChange={(e) => handleInputChange('product', idx, 'sku', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Purchase Price ($)</label>
                        <input type="number" value={product.purchase_price} placeholder="0.00" onChange={(e) => handleInputChange('product', idx, 'purchase_price', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Retail Price ($)</label>
                        <input type="number" value={product.selling_price} placeholder="0.00" onChange={(e) => handleInputChange('product', idx, 'selling_price', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Available Units</label>
                        <input type="number" value={product.initial_stock} placeholder="100" onChange={(e) => handleInputChange('product', idx, 'initial_stock', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-1 flex justify-center">
                        <button type="button" onClick={() => handleRemoveItem('product', idx)} disabled={products.length === 1} className="p-2 text-gray-500 hover:text-red-400 border border-transparent hover:border-red-500/10 rounded-lg disabled:opacity-40 transition mb-0.5">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => handleAddItem('product')} className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold hover:text-indigo-300 py-2 px-3 border border-indigo-500/10 hover:border-indigo-500/20 rounded-xl bg-indigo-500/5 transition">
                  <Plus className="h-3.5 w-3.5" /> Append Product Row
                </button>
              </div>
            )}

            {/* TAB SECTION 2: MANDATORY FIXED EXPENSES */}
            {activeStep === 'expenses' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Mandatory Overheads & Fixed Expenses</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Rent, utility pipelines, or licenses needed to evaluate exact real margin calculations.</p>
                </div>
                <div className="space-y-3">
                  {expenses.map((expense, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-gray-900/30 border border-gray-800/60 rounded-xl items-end">
                      <div className="sm:col-span-3">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Cost Core Category</label>
                        <select value={expense.category} onChange={(e) => handleInputChange('expense', idx, 'category', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none">
                          <option value="Rent">Rent Liability</option>
                          <option value="Electricity">Electricity/Utility</option>
                          <option value="Software">SaaS / Infrastructure</option>
                          <option value="Marketing">Marketing Overhead</option>
                          <option value="Other">Miscellaneous Costs</option>
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Description</label>
                        <input type="text" value={expense.description} placeholder="e.g. Main warehouse block lease" onChange={(e) => handleInputChange('expense', idx, 'description', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Gross Cost ($)</label>
                        <input type="number" value={expense.amount} placeholder="1200" onChange={(e) => handleInputChange('expense', idx, 'amount', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Monthly Recurrence Date</label>
                        <input type="number" min="1" max="31" value={expense.due_date} placeholder="5" onChange={(e) => handleInputChange('expense', idx, 'due_date', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-1 flex justify-center">
                        <button type="button" onClick={() => handleRemoveItem('expense', idx)} disabled={expenses.length === 1} className="p-2 text-gray-500 hover:text-red-400 transition mb-0.5">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => handleAddItem('expense')} className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold hover:text-indigo-300 py-2 px-3 border border-indigo-500/10 hover:border-indigo-500/20 rounded-xl bg-indigo-500/5 transition">
                  <Plus className="h-3.5 w-3.5" /> Append Cost Vector
                </button>
              </div>
            )}

            {/* TAB SECTION 3: EMPLOYEE LEDGER REGISTRY */}
            {activeStep === 'employees' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Human Resources & Salary Registry</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Logs workforce commitments to factor structural payroll payouts dynamically.</p>
                </div>
                <div className="space-y-3">
                  {employees.map((employee, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-gray-900/30 border border-gray-800/60 rounded-xl items-end">
                      <div className="sm:col-span-4">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Full Name</label>
                        <input type="text" value={employee.name} placeholder="John Doe" onChange={(e) => handleInputChange('employee', idx, 'name', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Role / Designation</label>
                        <input type="text" value={employee.role} placeholder="Manager / Sales" onChange={(e) => handleInputChange('employee', idx, 'role', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Monthly Wage ($)</label>
                        <input type="number" value={employee.salary} placeholder="2500" onChange={(e) => handleInputChange('employee', idx, 'salary', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Joining Date</label>
                        <input type="date" value={employee.joining_date} onChange={(e) => handleInputChange('employee', idx, 'joining_date', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none text-gray-400" />
                      </div>
                      <div className="sm:col-span-1 flex justify-center">
                        <button type="button" onClick={() => handleRemoveItem('employee', idx)} disabled={employees.length === 1} className="p-2 text-gray-500 hover:text-red-400 transition mb-0.5">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => handleAddItem('employee')} className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold hover:text-indigo-300 py-2 px-3 border border-indigo-500/10 hover:border-indigo-500/20 rounded-xl bg-indigo-500/5 transition">
                  <Plus className="h-3.5 w-3.5" /> Append Staff Member
                </button>
              </div>
            )}

            {/* TAB SECTION 4: PENDING LIABILITIES & DUES */}
            {activeStep === 'bills' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white">Pending Open Ledgers (Bills & Orders Receivable)</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Imports credit cycles directly into the system to feed upcoming cash flow projection engines.</p>
                </div>
                <div className="space-y-3">
                  {pendingBills.map((bill, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-gray-900/30 border border-gray-800/60 rounded-xl items-end">
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Ledger Scope</label>
                        <select value={bill.type} onChange={(e) => handleInputChange('bill', idx, 'type', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none">
                          <option value="Receivable">Receivable (Order Client)</option>
                          <option value="Payable">Payable (Vendor Bill)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Counterparty Entity Name</label>
                        <input type="text" value={bill.party_name} placeholder="Alpha Traders" onChange={(e) => handleInputChange('bill', idx, 'party_name', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Pending Balance ($)</label>
                        <input type="number" value={bill.amount} placeholder="450" onChange={(e) => handleInputChange('bill', idx, 'amount', e.target.value)} required className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Invoice Notes</label>
                        <input type="text" value={bill.description} placeholder="Batch #4 inventory balance due" onChange={(e) => handleInputChange('bill', idx, 'description', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Due Deadline</label>
                        <input type="date" value={bill.due_date} onChange={(e) => handleInputChange('bill', idx, 'due_date', e.target.value)} className="w-full bg-gray-950 border border-gray-800 rounded-lg p-2 text-xs text-white focus:border-indigo-500 focus:outline-none text-gray-400" />
                      </div>
                      <div className="sm:col-span-0.5 flex justify-center">
                        <button type="button" onClick={() => handleRemoveItem('bill', idx)} disabled={pendingBills.length === 1} className="p-2 text-gray-500 hover:text-red-400 transition mb-0.5">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => handleAddItem('bill')} className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold hover:text-indigo-300 py-2 px-3 border border-indigo-500/10 hover:border-indigo-500/20 rounded-xl bg-indigo-500/5 transition">
                  <Plus className="h-3.5 w-3.5" /> Append Pending Log
                </button>
              </div>
            )}

            {/* --- MULTI-TAB NAVIGATION FOOTER CONTROLS --- */}
            <div className="mt-8 pt-4 border-t border-gray-900/60 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-500 font-medium">All sessions are dynamically saved on intermediate tab switches locally.</p>
              </div>
              <div className="flex items-center gap-3">
                {activeStep !== 'bills' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const sequence = ['products', 'expenses', 'employees', 'bills'];
                      const nextIdx = sequence.indexOf(activeStep) + 1;
                      setActiveStep(sequence[nextIdx]);
                    }}
                    className="flex items-center gap-2 py-2 px-4 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/10 transition"
                  >
                    Proceed Next Step <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 py-2.5 px-5 text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-xl shadow-xl shadow-indigo-500/10 transition disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Structuring Ledgers...
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" /> Finalize Setup & Deploy AI
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

          </form>
        </div>
      </main>
    </div>
  );
}