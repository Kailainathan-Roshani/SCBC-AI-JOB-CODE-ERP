import React, { useState, useRef } from 'react';
import { Eye, FileUp, Paperclip, Trash2, ExternalLink } from 'lucide-react';
import { useForm15 } from '../context/Form15Context';
import { ATTACHMENT_CATEGORIES } from '../constants/formModules';
import { formatBytes, formatTimestamp } from '../utils/formatters';
import Modal from '../components/common/Modal';
import ModuleFooter from '../components/common/ModuleFooter';
import { validateAttachmentFile, validateAttachmentReadable } from '../utils/validation';

export default function AttachmentsModule() {
  const {
    bundle,
    saving,
    uploadAttachment,
    removeAttachment,
    saveCurrentDraft,
    prevStep,
    nextStep,
    addFlash,
  } = useForm15();

  const [category, setCategory] = useState(ATTACHMENT_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  const attachments = bundle.attachments || [];

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setUploadProgress(0);
    setFileError(validateAttachmentFile(file));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const validationError = await validateAttachmentReadable(selectedFile);
    if (validationError) {
      setFileError(validationError);
      addFlash(validationError, 'error');
      return;
    }
    setFileError('');
    setUploading(true);
    setUploadProgress(5);
    try {
      await uploadAttachment(selectedFile, category, notes, (pct) => {
        setUploadProgress(pct);
      });
      setSelectedFile(null);
      setNotes('');
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setUploading(false);
    }
  };

  const isImage = (mime = '', name = '') =>
    mime.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(name);

  const isPdf = (mime = '', name = '') =>
    mime === 'application/pdf' || /\.pdf$/i.test(name);

  return (
    <div className="grid" style={{ gap: '1.3rem' }}>
      <form className="glass reveal" onSubmit={handleUpload}>
        <div className="row" style={{ gap: '.65rem', marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}>
            <Paperclip size={20} />
          </span>
          <div>
            <h3 style={{ margin: 0 }}>Upload Supporting Statutory Documents</h3>
            <small>Files stored in Firebase Storage &amp; indexed in Firestore collection: attachments</small>
          </div>
        </div>

        <div className="grid g2">
          <div className="field">
            <label htmlFor="attCategory">Document Category *</label>
            <select
              id="attCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {ATTACHMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
              <label htmlFor="attFile">Select File (PDF, JPG, or PNG; max 10 MB) *</label>
            <input
              ref={fileInputRef}
              id="attFile"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileSelect}
              aria-invalid={Boolean(fileError)}
            />
            {fileError && <p className="err" role="alert">{fileError}</p>}
          </div>

          <div className="field field-span-2">
            <label htmlFor="attNotes">Document Reference / Notes</label>
            <input
              id="attNotes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional description or resolution reference"
            />
          </div>
        </div>

        {uploading && (
          <div style={{ marginBottom: '1rem' }}>
            <div className="row between" style={{ fontSize: '.82rem', marginBottom: '.35rem' }}>
              <span>Uploading to Firebase Storage...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="progress">
              <div style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-green"
          disabled={saving || uploading}
        >
          {uploading ? <span className="spinner" /> : <FileUp size={16} />}
          {uploading ? 'Uploading...' : 'Upload Attachment'}
        </button>
      </form>

      <div className="glass reveal">
        <h3 style={{ marginBottom: '1rem' }}>Uploaded Documents ({attachments.length})</h3>

        {attachments.length === 0 ? (
          <div className="empty-box">
            <h3>No Attachments Uploaded</h3>
            <p style={{ margin: 0 }}>
              Upload signed financial statements, auditor reports, or supporting resolutions above.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Notes</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attachments.map((att) => (
                  <tr key={att.id}>
                    <td>
                      <span className="badge gold">{att.category}</span>
                    </td>
                    <td>
                      <strong>{att.fileName}</strong>
                    </td>
                    <td>{formatBytes(att.fileSize)}</td>
                    <td>{att.notes || '—'}</td>
                    <td>{formatTimestamp(att.uploadedAtIso || att.createdAt)}</td>
                    <td>
                      <div className="row" style={{ gap: '.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setPreviewItem(att)}
                        >
                          <Eye size={13} />
                          Preview
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={saving}
                          onClick={() => removeAttachment(att)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ModuleFooter
          saving={saving}
          onPrev={prevStep}
          onSaveDraft={() => saveCurrentDraft('attachments')}
          onContinue={nextStep}
          continueLabel="Continue to Review & Submit"
        />
      </div>

      <Modal
        open={Boolean(previewItem)}
        title={previewItem ? `Document Preview: ${previewItem.fileName}` : 'Preview'}
        onClose={() => setPreviewItem(null)}
        footer={
          <>
            {previewItem?.downloadUrl && (
              <a
                href={previewItem.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-gold btn-sm"
              >
                <ExternalLink size={14} />
                Open Original
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPreviewItem(null)}
            >
              Close
            </button>
          </>
        }
      >
        {previewItem && (
          <div>
            <div className="row between" style={{ marginBottom: '1rem' }}>
              <span className="badge gold">{previewItem.category}</span>
              <small>
                {formatBytes(previewItem.fileSize)} &middot; {previewItem.mimeType}
              </small>
            </div>
            {isImage(previewItem.mimeType, previewItem.fileName) ? (
              <img
                src={previewItem.downloadUrl}
                alt={previewItem.fileName}
                style={{
                  maxWidth: '100%',
                  maxHeight: '65vh',
                  borderRadius: 12,
                  border: '1px solid var(--line)',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
            ) : isPdf(previewItem.mimeType, previewItem.fileName) ? (
              <iframe
                title={previewItem.fileName}
                src={previewItem.downloadUrl}
                className="preview-frame"
              />
            ) : (
              <div className="empty-box">
                <h3>Inline Preview Not Available for This File Type</h3>
                <p>
                  Use &ldquo;Open Original&rdquo; below to view or download{' '}
                  <strong>{previewItem.fileName}</strong> directly from Firebase Storage.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
