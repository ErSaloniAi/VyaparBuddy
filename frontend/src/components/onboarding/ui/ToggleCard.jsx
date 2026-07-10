export default function ToggleCard({ icon, question, checked, onChange, helper = '' }) {
  return (
    <div className={`ob-toggle ${checked ? 'ob-toggle--active' : ''}`}>
      <div className="ob-toggle__info">
        <span className="ob-toggle__icon">{icon}</span>
        <div>
          <span className="ob-toggle__text">{question}</span>
          {helper && <span className="ob-toggle__helper">{helper}</span>}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={question}
        className="ob-toggle__switch"
        onClick={() => onChange(!checked)}
      >
        <span className="ob-toggle__track">
          <span className="ob-toggle__thumb" />
        </span>
      </button>
    </div>
  );
}
