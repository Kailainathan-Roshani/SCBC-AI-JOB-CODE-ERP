import { useEffect, useRef } from 'react';
import { AlertCircle, Check, CircleDot } from 'lucide-react';
import { ProgressIndicator } from '../ProgressIndicator/ProgressIndicator';

export function HorizontalStepper({
  steps,
  currentStepIndex,
  completedSteps,
  errorSteps,
  onSelectStep,
  lastSavedAt,
  isSaving,
  hasUnsavedChanges,
}) {
  const activeBtnRef = useRef(null);

  useEffect(() => {
    if (activeBtnRef.current && typeof activeBtnRef.current.scrollIntoView === 'function') {
      activeBtnRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [currentStepIndex]);

  return (
    <nav className="ctfn-stepper-card" aria-label="CTFN Form Sections">
      <div className="ctfn-stepper-scroll" role="tablist" aria-orientation="horizontal">
        {steps.map((step, index) => {
          const isActive = index === currentStepIndex;
          const isCompleted = Boolean(completedSteps[step.id]);
          const hasError = Boolean(errorSteps[step.id]);

          const classNames = ['ctfn-step-btn'];
          if (isActive) classNames.push('is-active');
          else if (isCompleted) classNames.push('is-completed');
          if (hasError && !isActive) classNames.push('is-error');

          return (
            <button
              key={step.id}
              ref={isActive ? activeBtnRef : null}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'step' : undefined}
              className={classNames.join(' ')}
              onClick={() => onSelectStep(index)}
            >
              <div className="ctfn-step-top">
                <span className="ctfn-step-num">{step.number}</span>
                <span className="ctfn-step-indicator" aria-hidden="true">
                  {hasError && !isActive ? (
                    <AlertCircle size={16} />
                  ) : isCompleted && !isActive ? (
                    <Check size={14} strokeWidth={3} />
                  ) : (
                    <CircleDot size={15} />
                  )}
                </span>
              </div>
              <span className="ctfn-step-title">
                {step.number}. {step.title}
              </span>
            </button>
          );
        })}
      </div>

      <ProgressIndicator
        currentStepIndex={currentStepIndex}
        totalSteps={steps.length}
        completedCount={Object.values(completedSteps).filter(Boolean).length}
        lastSavedAt={lastSavedAt}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
      />
    </nav>
  );
}
