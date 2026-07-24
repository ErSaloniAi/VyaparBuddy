import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef, useMemo } from 'react';
import { validateGSTIN, validatePhone, getBusinessType } from '../config/businessTypeConfig';

// ─── Constants ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'vyaparbuddy_onboarding_draft';
const TOTAL_STEPS = 5;

// ─── Default State ────────────────────────────────────────────────────────────

const defaultData = {
  businessName: '',
  ownerName: '',
  phone: '',
  state: '',
  city: '',
  gstRegistered: false,
  gstin: '',
  businessType: '',
  config: {},
};

// ─── Draft Persistence ────────────────────────────────────────────────────────

function saveDraft(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        currentStep: state.currentStep,
        data: state.data,
        savedAt: Date.now(),
      })
    );
  } catch {
    // localStorage full or unavailable — fail silently
  }
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    // Expire drafts older than 7 days
    if (Date.now() - draft.savedAt > 7 * 24 * 60 * 60 * 1000) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

function createInitialState(prefilledData) {
  const saved = loadDraft();
  return {
    currentStep: saved?.currentStep ?? 0,
    direction: 1,
    data: {
      ...defaultData,
      ...(saved?.data ?? {}),
      // Merge registration data if no draft exists yet
      ...(prefilledData && !saved
        ? {
            businessName: prefilledData.business_name || '',
            ownerName: prefilledData.full_name || '',
          }
        : {}),
    },
    errors: {},
    touched: {},
    // Start as 'saved' if we loaded from draft, 'idle' otherwise
    autosaveStatus: saved ? 'saved' : 'idle',
    completed: false,
  };
}

export function clearOnboardingDraft() {
  localStorage.removeItem(STORAGE_KEY);
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateStep(step, data) {
  const errors = {};

  if (step === 1) {
    if (!data.businessName?.trim()) errors.businessName = 'Business name is required';
    if (!data.ownerName?.trim())    errors.ownerName    = 'Owner name is required';
    if (!data.state)                errors.state        = 'Please select your state';

    if (data.phone) {
      const phoneErr = validatePhone(data.phone);
      if (phoneErr) errors.phone = phoneErr;
    }
    if (data.gstRegistered && data.gstin) {
      const gstErr = validateGSTIN(data.gstin);
      if (gstErr) errors.gstin = gstErr;
    }
    if (data.gstRegistered && !data.gstin?.trim()) {
      errors.gstin = 'GSTIN is required when GST registered';
    }
  }

  if (step === 2) {
    if (!data.businessType) errors.businessType = 'Please select a business type';
  }

  return errors;
}

// ─── Reducer ──────────────────────────────────────────────────────────────────

function reducer(state, action) {
  switch (action.type) {
    case 'SET_FIELD': {
      const newData = { ...state.data, [action.field]: action.value };
      const newErrors = { ...state.errors };
      delete newErrors[action.field];
      return {
        ...state,
        data: newData,
        errors: newErrors,
        touched: { ...state.touched, [action.field]: true },
        autosaveStatus: 'saving',
      };
    }

    case 'SET_CONFIG_ANSWER':
      return {
        ...state,
        data: {
          ...state.data,
          config: { ...state.data.config, [action.questionId]: action.value },
        },
        autosaveStatus: 'saving',
      };

    case 'SET_BUSINESS_TYPE': {
      const type = getBusinessType(action.typeId);
      const defaultConfig = {};
      if (type) {
        type.configQuestions.forEach((q) => { defaultConfig[q.id] = q.default; });
      }
      return {
        ...state,
        data: { ...state.data, businessType: action.typeId, config: defaultConfig },
        errors: { ...state.errors, businessType: undefined },
        autosaveStatus: 'saving',
      };
    }

    case 'GO_NEXT': {
      const errors = validateStep(state.currentStep, state.data);
      if (Object.keys(errors).length > 0) return { ...state, errors };
      const next = Math.min(state.currentStep + 1, TOTAL_STEPS - 1);
      return { ...state, currentStep: next, direction: 1, errors: {}, autosaveStatus: 'saving' };
    }

    case 'GO_BACK': {
      const prev = Math.max(state.currentStep - 1, 0);
      return { ...state, currentStep: prev, direction: -1, errors: {}, autosaveStatus: 'saving' };
    }

    case 'GO_TO_STEP':
      if (action.step < state.currentStep) {
        return { ...state, currentStep: action.step, direction: -1, errors: {} };
      }
      return state;

    case 'MARK_SAVED':
      // Only transition if still in 'saving' state — prevents stale dispatches
      return state.autosaveStatus === 'saving'
        ? { ...state, autosaveStatus: 'saved' }
        : state;

    case 'MARK_COMPLETED':
      return { ...state, completed: true };

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

const OnboardingContext = createContext(null);

export function OnboardingProvider({ prefilledData, children }) {
  const [state, dispatch] = useReducer(
    reducer,
    prefilledData,           // passed as init arg
    createInitialState       // called once with prefilledData
  );

  // ── Autosave (debounced) ───────────────────────────────────────────────────
  // We deliberately avoid putting `state` in the dependency array because
  // it is a new object reference on every dispatch — that would cause an
  // infinite loop:  dispatch → new state → effect → dispatch → …
  // Instead we track autosaveStatus (a primitive string) and keep a ref
  // to the latest full state for use inside the timer.
  const stateRef = useRef(state);
  stateRef.current = state;

  const timerRef = useRef(null);

  useEffect(() => {
    if (state.autosaveStatus !== 'saving') return;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      saveDraft(stateRef.current);
      dispatch({ type: 'MARK_SAVED' });
    }, 500);

    return () => clearTimeout(timerRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.data]);  // ← primitive string, not the whole state object

  // ── Stable action creators ─────────────────────────────────────────────────
  const setField        = useCallback((field, value) => dispatch({ type: 'SET_FIELD',        field, value }),      []);
  const setConfigAnswer = useCallback((questionId, value) => dispatch({ type: 'SET_CONFIG_ANSWER', questionId, value }), []);
  const setBusinessType = useCallback((typeId) => dispatch({ type: 'SET_BUSINESS_TYPE', typeId }),                  []);
  const goNext          = useCallback(() => dispatch({ type: 'GO_NEXT' }),                                          []);
  const goBack          = useCallback(() => dispatch({ type: 'GO_BACK' }),                                          []);
  const goToStep        = useCallback((step) => dispatch({ type: 'GO_TO_STEP', step }),                             []);

  const value = useMemo(
    () => ({ state, dispatch, setField, setConfigAnswer, setBusinessType, goNext, goBack, goToStep }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state]  // stable callbacks never change; only state changes drive re-renders
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used within OnboardingProvider');
  return ctx;
}
