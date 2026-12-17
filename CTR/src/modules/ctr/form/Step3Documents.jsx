import React from 'react';
import DocumentUploader from '../components/DocumentUploader';

export default function Step3Documents({
  application,
  errors = {},
  actor,
  editable = true,
  onUploaded,
  onSaveDraftFirst,
}) {
  return (
    <div className="d-flex flex-column gap-3">
      {errors.documents ? (
        <div className="alert alert-warning py-2 px-3 small mb-0" role="alert">
          <i className="bi bi-exclamation-circle me-2" />
          {errors.documents}
        </div>
      ) : null}

      <DocumentUploader
        applicationId={application?.id || null}
        documents={application?.documents || {}}
        documentSummary={application?.documentSummary || null}
        editable={editable}
        actor={actor}
        onUploaded={onUploaded}
        onSaveDraftFirst={onSaveDraftFirst}
      />
    </div>
  );
}
