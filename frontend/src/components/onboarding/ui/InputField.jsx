export default function InputField({
  label,
  name,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  helper = '',
  error = '',
  valid = false,
  required = false,
  disabled = false,
  maxLength,
  autoFocus = false,
}) {
  const hasError = Boolean(error);
  let cls = 'ob-field';
  if (hasError) cls += ' ob-field--error';
  else if (valid && value) cls += ' ob-field--valid';

  return (
    <div className={cls}>
      {label && (
        <label className="ob-field__label" htmlFor={`ob-${name}`}>
          {label}
          {required && <span className="ob-field__req" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="ob-field__wrapper">
        <input
          id={`ob-${name}`}
          name={name}
          type={type}
          className="ob-field__input"
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          autoFocus={autoFocus}
          aria-invalid={hasError}
          aria-describedby={hasError ? `ob-${name}-error` : helper ? `ob-${name}-helper` : undefined}
        />
        {valid && value && !hasError && (
          <span className="ob-field__check" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </div>
      {hasError && (
        <p className="ob-field__error" id={`ob-${name}-error`} role="alert">{error}</p>
      )}
      {!hasError && helper && (
        <p className="ob-field__helper" id={`ob-${name}-helper`}>{helper}</p>
      )}
    </div>
  );
}
