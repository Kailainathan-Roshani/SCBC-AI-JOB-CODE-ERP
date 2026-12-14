import { ArrowLeft, ArrowRight, Loader2, Save, Send } from 'lucide-react';
import '../../styles/buttons.css';
import './FormButtons.css';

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
    <div className="glass actions-bar">
      <div className="actions-group">
        <button
          type="button"
          className="btn"
          onClick={onPrevious}
          disabled={isFirstStep || isSubmitting}
        >
          <ArrowLeft size={16} />
          <span>Previous</span>
        </button>

        <button
          type="button"
          className="btn btn-gold"
          onClick={onSaveProgress}
          disabled={isSaving || isSubmitting}
        >
          {isSaving ? <Loader2 size={16} className="ctfn-spin" /> : <Save size={16} />}
          <span>{isSaving ? 'Saving...' : 'Save Progress'}</span>
        </button>
      </div>

      <div className="actions-group">
        {!isLastStep ? (
          <button
            type="button"
            className="btn btn-gold"
            onClick={onNext}
            disabled={isUploadingDocs || isSubmitting}
          >
            <span>Next Section</span>
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-green"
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
