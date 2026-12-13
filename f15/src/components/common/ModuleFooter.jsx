import React from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';

export default function ModuleFooter({
  onPrev,
  onSaveDraft,
  onContinue,
  prevLabel = 'Previous',
  continueLabel = 'Save & Continue',
  showPrev = true,
  showSaveDraft = true,
  showContinue = true,
  saving = false,
  continueClass = 'btn-gold',
  continueType = 'button',
}) {
  return (
    <div className="actions between no-print" style={{ marginTop: '1.8rem', paddingTop: '1.2rem', borderTop: '1px solid var(--line)' }}>
      <div>
        {showPrev && (
          <button
            type="button"
            className="btn"
            onClick={onPrev}
            disabled={saving}
          >
            <ArrowLeft size={16} />
            {prevLabel}
          </button>
        )}
      </div>

      <div className="row" style={{ gap: '.75rem' }}>
        {showSaveDraft && (
          <button
            type="button"
            className="btn"
            onClick={onSaveDraft}
            disabled={saving}
          >
            {saving ? <span className="spinner" /> : <Save size={16} />}
            Save Draft
          </button>
        )}

        {showContinue && (
          <button
            type={continueType}
            className={`btn ${continueClass}`}
            onClick={continueType === 'button' ? onContinue : undefined}
            disabled={saving}
          >
            {saving ? <span className="spinner" /> : null}
            {continueLabel}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
