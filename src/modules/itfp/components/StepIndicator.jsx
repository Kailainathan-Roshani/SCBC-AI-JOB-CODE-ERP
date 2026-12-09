import { Check } from 'lucide-react';

export default function StepIndicator({ steps, current, onStepClick, locked }) {
  return (
    <div className="itfp-steps" role="tablist" aria-label="Filing steps">
      {steps.map((label, idx) => {
        const isActive = idx === current;
        const isDone = idx < current;
        return (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`itfp-step-btn ${isActive ? 'active' : isDone ? 'done' : ''}`}
            onClick={() => onStepClick(idx)}
            disabled={locked && idx > steps.length - 1}
          >
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                background: isActive ? '#EAB308' : isDone ? '#10B981' : 'rgba(148,163,184,0.2)',
                color: isActive || isDone ? '#0B0F19' : '#F8FAFC',
                fontWeight: 800,
              }}
            >
              {isDone ? <Check size={11} /> : idx + 1}
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
