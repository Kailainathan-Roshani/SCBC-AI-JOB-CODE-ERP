import DocumentUploader from "../components/DocumentUploader.jsx";
import { DOC_TYPES } from "../constants.js";

export default function Step5Documents({
  form,
  errors,
  disabled,
  appId,
  user,
  onDocumentsChange,
  ensureApplication,
}) {
  const pendingDocuments = DOC_TYPES.filter(
    (d) => !(form.documents?.[d.key] || []).length,
  );

  return (
    <>
      <h5 className="mb-3">Document Upload</h5>

      <p className="text-muted">
        Upload clear scans or continue to the next step. Pending documents can
        be uploaded later.
      </p>

      {pendingDocuments.length > 0 ? (
        <div className="alert alert-warning">
          <strong>Documents Pending</strong>
          <div>
            {pendingDocuments.length} of {DOC_TYPES.length} documents are
            pending.
          </div>
          <div className="small mt-1">
            You can continue without uploading documents.
          </div>
        </div>
      ) : (
        <div className="alert alert-success">
          All required document types have uploads.
        </div>
      )}

      {DOC_TYPES.map((d) => (
        <DocumentUploader
          key={d.key}
          docType={d.key}
          label={d.label}
          multiple={d.multiple}
          items={form.documents?.[d.key] || []}
          appId={appId}
          user={user}
          disabled={disabled}
          error={errors?.[`documents.${d.key}`]}
          ensureApplication={ensureApplication}
          onChange={(items) =>
            onDocumentsChange({
              ...form.documents,
              [d.key]: items,
            })
          }
        />
      ))}
    </>
  );
}
