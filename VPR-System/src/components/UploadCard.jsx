import { useId, useState } from 'react';
import { FiCheckCircle, FiExternalLink, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { openStoredFile, uploadFile } from '../lib/storage';
import ProgressBar from './ProgressBar';

export default function UploadCard({
  docType,
  uploadedDoc = null,
  onUploaded,
  onRemove,
  readOnly = false,
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);
    setProgress(0);

    try {
      const result = await uploadFile(file, 'vpr_documents', setProgress);
      onUploaded({
        docType,
        ...result,
      });
    } catch (err) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="upload-card">
      <div className="upload-card-head">
        <div className="upload-icon">
          {uploadedDoc ? <FiCheckCircle size={16} /> : <FiUploadCloud size={16} />}
        </div>
        <div className="upload-card-meta">
          <strong>{docType}</strong>
          <small>
            {uploadedDoc
              ? uploadedDoc.fileName
              : uploading
              ? `Uploading (${progress}%)...`
              : 'PDF, JPG, PNG supported'}
          </small>
        </div>
      </div>

      {uploading && <ProgressBar percent={progress} />}

      {error && <p className="err">{error}</p>}

      <div className="upload-card-actions">
        {uploadedDoc ? (
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={async () => {
                try {
                  setError('');
                  await openStoredFile(uploadedDoc);
                } catch (err) {
                  setError(err?.message || 'Unable to open file.');
                }
              }}
            >
              <FiExternalLink size={13} />
              <span>View File</span>
            </button>
            {!readOnly && onRemove && (
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Remove ${docType}`}
                onClick={() => onRemove(uploadedDoc)}
              >
                <FiTrash2 />
              </button>
            )}
          </>
        ) : !readOnly ? (
          <>
            <input
              id={inputId}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              className="file-input-hidden"
              onChange={handleFileChange}
              disabled={uploading}
            />
            <label htmlFor={inputId} className="btn btn-sm">
              <FiUploadCloud size={13} />
              <span>{uploading ? 'Uploading...' : 'Select File'}</span>
            </label>
          </>
        ) : (
          <span className="badge muted">Not Uploaded</span>
        )}
      </div>
    </div>
  );
}
