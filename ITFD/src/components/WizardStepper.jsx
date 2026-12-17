import React from 'react';
import { Check } from 'lucide-react';
import { WIZARD_STEPS } from '../constants/navigation';

export default function WizardStepper({
  currentStep,
  onStepSelect,
  completedSteps = [],
}) {
  return (
    <div className="itfd-stepper mb-4" role="tablist" aria-label="ITFD Application Steps">
      {WIZARD_STEPS.map((item) => {
        const isActive = currentStep === item.step;
        const isCompleted = completedSteps.includes(item.step) && !isActive;

        return (
          <button
            key={item.step}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`itfd-step-btn ${isActive ? 'active' : ''} ${
              isCompleted ? 'completed' : ''
            }`}
            onClick={() => onStepSelect(item.step)}
          >
            <span className="itfd-step-index">
              {isCompleted ? <Check size={14} /> : item.step}
            </span>
            <span className="min-w-0">
              <span className="d-block fw-bold small text-truncate">
                {item.title}
              </span>
              <span
                className="d-block text-truncate"
                style={{ fontSize: '0.72rem', opacity: 0.8 }}
              >
                {item.subtitle}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
