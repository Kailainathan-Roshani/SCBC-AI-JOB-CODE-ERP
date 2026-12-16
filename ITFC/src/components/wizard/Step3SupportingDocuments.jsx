import React from 'react';
import { FileCheck2, HardDrive } from 'lucide-react';
import { CATEGORY_CONFIG } from '../../constants/categories';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  DOCUMENT_STATUS_OPTIONS,
  STORAGE_DISABLED_NOTICE,
} from '../../constants/documents';

export default function Step3SupportingDocuments({
  formData,
  errors = {},
  onChange,
}) {
  const docs = formData.supportingDocuments || {};
  const recommended =
    CATEGORY_CONFIG[formData.taxpayerCategory]?.recommendedDocuments || [];

  const updateDocItem = (key, patch) => {
    const prev = docs[key] || {
      checked: false,
      status: 'Not Provided',
      referenceNote: '',
      verifiedByAdmin: false,
      adminNote: '',
    };
    const next = { ...prev, ...patch };
    if (patch.status !== undefined) {
      next.checked = patch.status === 'Provided';
    }
    if (patch.checked !== undefined && patch.status === undefined) {
      next.status = patch.checked ? 'Provided' : 'Not Provided';
    }

    onChange({
      ...formData,
      supportingDocuments: {
        ...docs,
        [key]: next,
      },
    });
  };

  return (
    <div className="scbc-panel">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <FileCheck2 size={18} className="text-scbc-gold" />
          <h2 className="h6 mb-0 fw-bold">
            Step 3 â€” Supporting Documents Checklist
          </h2>
        </div>
        <span className="small text-scbc-muted">
          6 standard ITFC document categories
        </span>
      </div>

      <div className="scbc-panel-body">
        <div className="scbc-notice scbc-notice-info mb-4" role="status">
          <div className="d-flex align-items-start gap-2">
            <HardDrive size={18} className="mt-1 flex-shrink-0" />
            <div>
              <div className="fw-semibold">
                Document Attachments Disabled in This Version
              </div>
              <div className="small mt-1">{STORAGE_DISABLED_NOTICE}</div>
            </div>
          </div>
        </div>

        {(errors.supportingDocuments || errors.nicCopy) && (
          <div className="scbc-notice scbc-notice-danger mb-3" role="alert">
            {errors.supportingDocuments || errors.nicCopy}
          </div>
        )}

        <div className="row g-3">
          {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
            const entry = docs[item.key] || {
              checked: false,
              status: 'Not Provided',
              referenceNote: '',
            };
            const isRecommended = recommended.includes(item.key);
            const isProvided = entry.status === 'Provided';

            return (
              <div key={item.key} className="col-md-6">
                <div className={`scbc-doc-card ${isProvided ? 'provided' : ''}`}>
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div>
                      <div className="fw-semibold">{item.label}</div>
                      <div className="small text-scbc-muted">
                        {item.description}
                      </div>
                    </div>
                    {isRecommended && (
                      <span className="scbc-badge scbc-badge-pending">
                        Recommended
                      </span>
                    )}
                  </div>

                  <div className="row g-2 align-items-center mt-2">
                    <div className="col-sm-5">
                      <label
                        className="form-label small"
                        htmlFor={`doc-status-${item.key}`}
                      >
                        Checklist Status
                      </label>
                      <select
                        id={`doc-status-${item.key}`}
                        className="form-select form-select-sm"
                        value={entry.status || 'Not Provided'}
                        onChange={(e) =>
                          updateDocItem(item.key, { status: e.target.value })
                        }
                      >
                        {DOCUMENT_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-sm-7">
                      <label
                        className="form-label small"
                        htmlFor={`doc-note-${item.key}`}
                      >
                        Reference / Verification Note
                      </label>
                      <input
                        id={`doc-note-${item.key}`}
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Physical copy ref / folio note"
                        value={entry.referenceNote || ''}
                        onChange={(e) =>
                          updateDocItem(item.key, {
                            referenceNote: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

