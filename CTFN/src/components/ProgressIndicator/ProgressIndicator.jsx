import { CheckCircle2, Cloud, Loader2 } from 'lucide-react';
import '../HorizontalStepper/HorizontalStepper.css';

export function ProgressIndicator({
  currentStepIndex,
  totalSteps,
  completedCount,
  lastSavedAt,
  isSaving,
  hasUnsavedChanges,
}) {
  const progressPercent = Math.round(((currentStepIndex + 1) / totalSteps) * 100);

  return (
    <div className="progress-row">
      <div className="progress-track-wrap">
        <div className="progress-labels">
          <span>
            Section <strong style={{ color: 'var(--text)' }}>{currentStepIndex + 1}</strong> of{' '}
            <strong style={{ color: 'var(--text)' }}>{totalSteps}</strong> &middot;{' '}
            <span style={{ color: 'var(--gold)' }}>{completedCount} verified</span>
          </span>
          <strong className="ctfn-mono" style={{ color: 'var(--cyan)' }}>
            {progressPercent}%
          </strong>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="save-status">
        {isSaving ? (
          <>
            <Loader2 size={14} className="ctfn-spin" color="#22D3EE" />
            <span>Saving to Cloud Firestore...</span>
          </>
        ) : lastSavedAt && !hasUnsavedChanges ? (
          <>
            <CheckCircle2 size={14} color="#10B981" />
            <span>Synced to Firestore at {new Date(lastSavedAt).toLocaleTimeString()}</span>
          </>
        ) : hasUnsavedChanges ? (
          <>
            <Cloud size={14} color="#EAB308" />
            <span>Unsaved edits &middot; auto-saving shortly</span>
          </>
        ) : (
          <>
            <Cloud size={14} color="#22D3EE" />
            <span>Cloud Firestore Auto-Save Ready</span>
          </>
        )}
      </div>
    </div>
  );
}
