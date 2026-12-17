import React from 'react';

export default function StepIndicator({ steps, currentStep, onStepSelect, completedSteps = [] }) {
  return (
    <div className="ctr-stepper" role="tablist" aria-label="CTR Application Steps">
      {steps.map((step) => {
        const isActive = step.number === currentStep;
        const isDone = completedSteps.includes(step.number) && !isActive;

        return (
          <button
            key={step.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onStepSelect?.(step.number)}
            className={`ctr-step-pill ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
          >
            <span className="ctr-step-num">
              {isDone ? <i className="bi bi-check-lg" /> : step.number}
            </span>
            <div>
              <div className="fw-bold" style={{ fontSize: '0.88rem' }}>
                {step.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: isActive ? '#e7edf7' : '#9fb2cc' }}>
                {step.subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
