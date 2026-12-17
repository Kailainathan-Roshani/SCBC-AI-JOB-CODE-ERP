import React from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';

export default function ModuleFooter({
  onPrev,
  onSave,
  onContinue,
  showPrev = true,
  showSave = true,
  showContinue = true,
  continueLabel = 'Save & Continue',
  saving = false,
}) {
  return (
    <div className="actions between no-print" style={{ marginTop: '1.4rem' }}>
      <div>
        {showPrev && (
          <button type="button" className="btn" onClick={onPrev} disabled={saving}>
            <ArrowLeft size={16} />
            Previous
          </button>
        )}
      </div>
      <div className="row">
        {showSave && (
          <button type="button" className="btn" onClick={onSave} disabled={saving}>
            {saving ? <span className="spinner" /> : <Save size={16} />}
            Save Draft
          </button>
        )}
        {showContinue && (
          <button type="button" className="btn btn-gold" onClick={onContinue} disabled={saving}>
            {continueLabel}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
