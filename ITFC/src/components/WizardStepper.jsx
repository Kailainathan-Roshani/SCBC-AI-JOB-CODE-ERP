import React from 'react';
import { Check } from 'lucide-react';

export const WIZARD_STEPS = [
  { number: 1, title: 'Client Basic Details', subtitle: 'Identity & contact' },
  { number: 2, title: 'Taxpayer Category & Income', subtitle: 'Category-specific fields' },
  { number: 3, title: 'Supporting Documents', subtitle: 'Checklist verification' },
  { number: 4, title: 'Fee & Payment', subtitle: 'Payment tracking' },
  { number: 5, title: 'Review & Submit', subtitle: 'Confirm & submit' },
];

export default function WizardStepper({
  currentStep,
  completedSteps = {},
  onStepClick,
}) {
  return (
    <div className="scbc-wizard-steps mb-4">
      {WIZARD_STEPS.map((step) => {
        const isActive = currentStep === step.number;
        const isDone = Boolean(completedSteps[step.number]) && !isActive;

        return (
          <button
            key={step.number}
            type="button"
            onClick={() => onStepClick?.(step.number)}
            className={`scbc-wizard-step ${isActive ? 'active' : ''} ${
              isDone ? 'completed' : ''
            }`}
          >
            <span className="scbc-step-circle">
              {isDone ? <Check size={14} /> : step.number}
            </span>
            <span className="min-w-0">
              <div className="small fw-semibold text-truncate">{step.title}</div>
              <div
                className="text-scbc-muted text-truncate"
                style={{ fontSize: '0.72rem' }}
              >
                {step.subtitle}
              </div>
            </span>
          </button>
        );
      })}
    </div>
  );
}
