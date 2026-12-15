import { CheckCircle2, FileCheck2, Info } from 'lucide-react';
import {
  REQUIRED_DOCUMENT_CHECKLIST,
  STORAGE_DISABLED_NOTICE,
} from '../constants/checklist.js';

/**
 * Displays or edits the ITFB supporting document checklist without Firebase Storage.
 */
export default function DocumentChecklistSection({
  checklist = {},
  mode = 'readonly', // 'edit' | 'verify' | 'readonly'
  errors = {},
  onChange,
  onVerifyToggle,
}) {
  const handleItemChange = (key, field, value) => {
    if (!onChange) return;
    onChange({
      ...checklist,
      [key]: {
        ...(checklist[key] || {}),
        [field]: value,
      },
    });
  };

  return (
    <div>
      <div className="scbc-alert-info p-3 mb-3 d-flex align-items-start gap-2">
        <Info size={18} className="flex-shrink-0 mt-1 text-info" />
        <div className="small">
          <strong>Document Attachments Disabled:</strong> {STORAGE_DISABLED_NOTICE}
        </div>
      </div>

      <div className="row g-3">
        {REQUIRED_DOCUMENT_CHECKLIST.map((item) => {
          const state = checklist[item.key] || {};
          const errorMsg = errors[`checklist_${item.key}`];

          return (
            <div key={item.key} className="col-12 col-md-6">
              <div
                className={`scbc-panel-secondary p-3 h-100 ${
                  errorMsg ? 'border-danger' : ''
                }`}
              >
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <FileCheck2 size={18} className="text-info flex-shrink-0" />
                    <div>
                      <div className="fw-semibold">
                        {item.label}{' '}
                        {item.required && (
                          <span className="text-warning small">*Required</span>
                        )}
                      </div>
                      <div className="small text-muted">{item.description}</div>
                    </div>
                  </div>
                </div>

                {mode === 'edit' ? (
                  <>
                    <div className="form-check mt-3 mb-2">
                      <input
                        id={`chk_${item.key}`}
                        type="checkbox"
                        className="form-check-input"
                        checked={Boolean(state.provided)}
                        onChange={(e) =>
                          handleItemChange(item.key, 'provided', e.target.checked)
                        }
                      />
                      <label
                        htmlFor={`chk_${item.key}`}
                        className="form-check-label fw-medium"
                      >
                        Confirmed physical/verified copy ready for submission
                      </label>
                    </div>
                    {errorMsg && (
                      <div className="text-danger small mb-2">{errorMsg}</div>
                    )}
                    <div className="mb-2">
                      <label className="form-label">Document Reference / Serial</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Optional reference or certificate serial"
                        value={state.documentReference || ''}
                        onChange={(e) =>
                          handleItemChange(
                            item.key,
                            'documentReference',
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="form-label">Document Remarks</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Optional notes"
                        value={state.remarks || ''}
                        onChange={(e) =>
                          handleItemChange(item.key, 'remarks', e.target.value)
                        }
                      />
                    </div>
                  </>
                ) : (
                  <div className="mt-3 pt-2 border-top border-secondary border-opacity-25">
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <span
                        className={`scbc-badge ${
                          state.provided
                            ? 'scbc-badge-completed'
                            : 'scbc-badge-correction'
                        }`}
                      >
                        {state.provided ? 'Provided in Checklist' : 'Not Checked'}
                      </span>
                      <span
                        className={`scbc-badge ${
                          state.adminVerified
                            ? 'scbc-badge-completed'
                            : 'scbc-badge-draft'
                        }`}
                      >
                        <CheckCircle2 size={12} />
                        {state.adminVerified
                          ? 'Admin Verified'
                          : 'Pending Admin Verification'}
                      </span>
                    </div>

                    <div className="small text-muted">
                      <strong>Reference:</strong>{' '}
                      {state.documentReference || 'Not provided'}
                    </div>
                    {state.remarks && (
                      <div className="small text-muted mt-1">
                        <strong>Remarks:</strong> {state.remarks}
                      </div>
                    )}

                    {mode === 'verify' && onVerifyToggle && (
                      <div className="form-check mt-3">
                        <input
                          id={`verify_${item.key}`}
                          type="checkbox"
                          className="form-check-input"
                          checked={Boolean(state.adminVerified)}
                          onChange={(e) =>
                            onVerifyToggle(item.key, e.target.checked)
                          }
                        />
                        <label
                          htmlFor={`verify_${item.key}`}
                          className="form-check-label fw-semibold text-info"
                        >
                          Mark {item.label} as verified by reviewer
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
