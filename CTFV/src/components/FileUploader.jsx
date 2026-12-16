import React, { useRef, useState } from 'react';
import { uploadDocumentFile, validateUploadFile } from '../firebase/storageService';
import { useApp } from '../context/AppContext';

export default function FileUploader({
  label = 'Upload Document',
  category = 'supporting-document',
  companyId = '',
  companyName = '',
  relatedType = '',
  relatedId = '',
  titlePrefix = '',
  existingUrl = '',
  existingName = '',
  onUploaded,
}) {
  const { notify, isFirebaseConfigured } = useApp();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const validationErr = validateUploadFile(file);
    if (validationErr) {
      setError(validationErr);
      notify(validationErr, 'error');
      e.target.value = '';
      return;
    }

    if (!isFirebaseConfigured) {
      const msg = 'Firebase Storage is not configured. Set VITE_FIREBASE_* variables in .env.';
      setError(msg);
      notify(msg, 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);
    setProgress(2);

    try {
      const uploaded = await uploadDocumentFile({
        file,
        category,
        companyId: companyId || 'general',
        companyName,
        relatedType,
        relatedId,
        title: titlePrefix ? `${titlePrefix} – ${file.name}` : file.name,
        onProgress: (pct) => setProgress(pct),
      });
      notify(`Uploaded "${file.name}" successfully.`, 'success');
      onUploaded?.(uploaded);
    } catch (err) {
      const msg = err?.message || 'File upload failed.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label>{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.xls"
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && (
        <div className="upload-status">
          <div className="row between">
            <small className="muted">
              <span className="spinner" style={{ marginRight: 6 }} />
              Uploading to Firebase Storage...
            </small>
            <small style={{ color: 'var(--gold)' }}>{progress}%</small>
          </div>
          <div className="progress">
            <div style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      {error && <p className="err">{error}</p>}
      {!uploading && existingUrl && (
        <div className="row" style={{ marginTop: '.25rem' }}>
          <span className="badge ok">Attached: {existingName || 'Document'}</span>
          <a href={existingUrl} target="_blank" rel="noreferrer" className="btn btn-sm">
            Open File
          </a>
        </div>
      )}
    </div>
  );
}
