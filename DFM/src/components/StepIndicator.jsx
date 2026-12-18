import { Check } from 'lucide-react';
import { FORM_STEPS } from '../constants/dfmConstants.js';

export default function StepIndicator({ currentStep, maxVisitedStep = 1, onStepClick }) {
  return (
    <div className="scbc-stepper mb-4" role="tablist" aria-label="DFM record steps">
      {FORM_STEPS.map((step) => {
        const isActive = currentStep === step.id;
        const isCompleted = step.id < currentStep;
        const isClickable = Boolean(onStepClick) && step.id <= Math.max(maxVisitedStep, currentStep);

        return (
          <button
            key={step.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={!isClickable}
            onClick={() => isClickable && onStepClick(step.id)}
            className={`scbc-step-pill ${isActive ? 'active' : ''} ${
              isCompleted ? 'completed' : ''
            }`}
          >
            <span className="scbc-step-num">
              {isCompleted ? <Check size={14} /> : step.id}
            </span>
            <span className="min-w-0">
              <div className="fw-semibold small text-truncate">{step.title}</div>
              <div className="text-secondary text-truncate" style={{ fontSize: '0.73rem' }}>
                {step.subtitle}
              </div>
            </span>
          </button>
        );
      })}
    </div>
  );
}
