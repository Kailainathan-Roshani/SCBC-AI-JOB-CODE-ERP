
import DocumentUploader from '../components/DocumentUploader.jsx';
import { DOC_TYPES } from '../constants.js';
import { isDocumentRequired } from '../utils/validation.js';

export default function Step4Documents({
  form,
  errors,
  disabled,
  user,
  ensureApplication,
  onDocumentsSynced,
}) {
  return (
    <div>
      <div className="mb-3">
        <h5 className="mb-1">Step 4 — Supporting Documents</h5>
        <p className="text-muted small mb-0">
          Upload documents when available. Required documents can remain pending during initial staff submission. PDF, JPG, JPEG, or PNG up to 10 MB per file.
        </p>
      </div>

      {DOC_TYPES.map((docDef) => {
        const required = isDocumentRequired(docDef.key, form);
        const items = form.documents?.[docDef.key] || [];
        const conditionalLabel =
          docDef.conditionalOn && !required
            ? `Conditional (${docDef.conditionalOn})`
            : 'Optional';

        return (
          <div key={docDef.key}>
            {items.length === 0 && (
              <div className="mb-2">
                {required ? (
                  <span className="badge bg-warning text-dark">
                    Pending — Required Document
                  </span>
                ) : (
                  <span className="badge bg-secondary">
                    Not Provided — Optional
                  </span>
                )}
              </div>
            )}

            <DocumentUploader
              documentKey={docDef.key}
              label={docDef.label}
              required={required}
              conditionalLabel={conditionalLabel}
              multiple={Boolean(docDef.multiple)}
              help={docDef.help}
              items={items}
              allDocuments={form.documents}
              onDocumentsSynced={onDocumentsSynced}
              ensureApplication={ensureApplication}
              user={user}
              disabled={disabled}
              error={errors[`documents.${docDef.key}`]}
            />
          </div>
        );
      })}
    </div>
  );
}
