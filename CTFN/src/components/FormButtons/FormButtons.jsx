import { ArrowLeft, ArrowRight, Loader2, Save, Send } from 'lucide-react';

export function FormButtons({
  isFirstStep,
  isLastStep,
  onPrevious,
  onNext,
  onSaveProgress,
  onFinalSubmit,
  isSaving,
  isSubmitting,
  isUploadingDocs,
}) {
  return (
    <div className="ctfn-actions-bar">
      <div className="ctfn-actions-group">
        <button
          type="button"
          className="ctfn-btn ctfn-btn--secondary"
          onClick={onPrevious}
          disabled={isFirstStep || isSubmitting}
        >
          <ArrowLeft size={16} />
          <span>Previous</span>
        </button>

        <button
          type="button"
          className="ctfn-btn ctfn-btn--gold"
          onClick={onSaveProgress}
          disabled={isSaving || isSubmitting}
        >
          {isSaving ? <Loader2 size={16} className="ctfn-spin" /> : <Save size={16} />}
          <span>{isSaving ? 'Saving...' : 'Save Progress'}</span>
        </button>
      </div>

      <div className="ctfn-actions-group">
        {!isLastStep ? (
          <button
            type="button"
            className="ctfn-btn ctfn-btn--primary"
            onClick={onNext}
            disabled={isUploadingDocs || isSubmitting}
          >
            <span>Next Section</span>
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="ctfn-btn ctfn-btn--emerald"
            onClick={onFinalSubmit}
            disabled={isSubmitting || isUploadingDocs}
          >
            {isSubmitting ? <Loader2 size={16} className="ctfn-spin" /> : <Send size={16} />}
            <span>{isSubmitting ? 'Submitting Application...' : 'Final Submission'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
