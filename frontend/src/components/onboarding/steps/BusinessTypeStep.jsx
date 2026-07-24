import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../../context/OnboardingContext';
import { BUSINESS_TYPES } from '../../../config/businessTypeConfig';

export default function BusinessTypeStep() {
  const { t } = useTranslation();
  const { state, setBusinessType, goNext, goBack } = useOnboarding();
  const selected = state.data.businessType;
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return BUSINESS_TYPES;
    const q = search.toLowerCase().trim();
    return BUSINESS_TYPES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSelect = (typeId) => {
    setBusinessType(typeId);
  };

  return (
    <div className="ob-type">
      <div className="ob-step-header">
        <h2 className="ob-step-header__title">{t('onboarding.business_type.title')}</h2>
        <p className="ob-step-header__desc">{t('onboarding.business_type.subtitle')}</p>
      </div>

      {/* Search */}
      <div className="ob-type__search-wrap">
        <svg className="ob-type__search-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 12L16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          className="ob-type__search"
          placeholder={t('onboarding.business_type.search_placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search business types"
        />
        {search && (
          <button
            className="ob-type__search-clear"
            onClick={() => setSearch('')}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* Error */}
      {state.errors.businessType && (
        <p className="ob-type__error" role="alert">{state.errors.businessType}</p>
      )}

      {/* Grid */}
      <div className="ob-type__grid">
        {filtered.map((type) => {
          const isSelected = selected === type.id;
          return (
            <button
              key={type.id}
              className={`ob-type__card ${isSelected ? 'ob-type__card--selected' : ''}`}
              onClick={() => handleSelect(type.id)}
              style={{ '--card-color': type.color }}
              aria-pressed={isSelected}
            >
              <span className="ob-type__card-icon">{type.icon}</span>
              <span className="ob-type__card-name">{t(`onboarding.business_type.types.${type.id}`, type.name)}</span>
              <span className="ob-type__card-desc">{t(`onboarding.business_type.descs.${type.id}`, type.description)}</span>
              {isSelected && (
                <span className="ob-type__card-check">
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <circle cx="9" cy="9" r="9" fill="var(--card-color)" />
                    <path d="M5 9.5L7.5 12L13 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="ob-type__empty">
          <span>🔍</span>
          <p>{t('onboarding.business_type.empty_search', { search })}</p>
          <p>{t('onboarding.business_type.empty_hint')}</p>
        </div>
      )}

      <div className="ob-nav">
        <button className="ob-btn ob-btn--ghost" onClick={goBack}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('common.back')}
        </button>
        <button className="ob-btn ob-btn--primary" onClick={goNext}>
          {t('common.continue')}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
