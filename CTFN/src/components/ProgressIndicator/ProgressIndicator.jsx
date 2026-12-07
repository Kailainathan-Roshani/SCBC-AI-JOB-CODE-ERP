import { CheckCircle2, Cloud, Loader2 } from 'lucide-react';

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
    <div className="ctfn-progress-row">
      <div className="ctfn-progress-track-wrap">
        <div className="ctfn-progress-labels">
          <span>
            Section <strong>{currentStepIndex + 1}</strong> of <strong>{totalSteps}</strong> &middot;{' '}
            <span style={{ color: 'var(--accent-gold-light)' }}>
              {completedCount} verified
            </span>
          </span>
          <strong className="ctfn-mono" style={{ color: 'var(--accent-cyan)' }}>
            {progressPercent}%
          </strong>
        </div>
        <div
          className="ctfn-progress-bar-bg"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="ctfn-progress-bar-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="ctfn-save-status">
        {isSaving ? (
          <>
            <Loader2 size={14} className="ctfn-spin" color="#22d3ee" />
            <span>Saving to Cloud Firestore...</span>
          </>
        ) : lastSavedAt && !hasUnsavedChanges ? (
          <>
            <CheckCircle2 size={14} color="#34d399" />
            <span>Synced to Firestore at {new Date(lastSavedAt).toLocaleTimeString()}</span>
          </>
        ) : hasUnsavedChanges ? (
          <>
            <Cloud size={14} color="#f3d778" />
            <span>Unsaved edits &middot; auto-saving shortly</span>
          </>
        ) : (
          <>
            <Cloud size={14} color="#22d3ee" />
            <span>Cloud Firestore Auto-Save Ready</span>
          </>
        )}
      </div>
    </div>
  );
}
