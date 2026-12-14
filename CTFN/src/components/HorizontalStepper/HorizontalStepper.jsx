import { useEffect, useRef } from 'react';
import { AlertCircle, Check, CircleDot } from 'lucide-react';
import { ProgressIndicator } from '../ProgressIndicator/ProgressIndicator';
import './HorizontalStepper.css';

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
    <nav className="glass stepper-card" aria-label="CTFN Form Sections">
      <div className="steps-scroll">
        <div className="steps" role="tablist" aria-orientation="horizontal">
          {steps.map((step, index) => {
            const isActive = index === currentStepIndex;
            const isCompleted = Boolean(completedSteps[step.id]);
            const hasError = Boolean(errorSteps[step.id]);

            const classNames = ['step-tab'];
            if (isActive) classNames.push('active');
            else if (isCompleted) classNames.push('done');
            if (hasError && !isActive) classNames.push('error');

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
                <span className="step-num">{step.number}.</span>{' '}
                <span>{step.title}</span>
                <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center' }}>
                  {hasError && !isActive ? (
                    <AlertCircle size={14} />
                  ) : isCompleted && !isActive ? (
                    <Check size={14} strokeWidth={3} />
                  ) : (
                    <CircleDot size={13} />
                  )}
                </span>
              </button>
            );
          })}
        </div>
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
