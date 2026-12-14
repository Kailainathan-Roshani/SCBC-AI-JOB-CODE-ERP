import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  FolderOpen,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { UPLOAD_POLICY } from '../../config/formSchema';
import {
  DOCUMENT_CATEGORIES,
  buildCloudinaryDownloadUrl,
  formatFileSize,
} from '../../services/storageService';
import { FieldError, SectionHeader } from '../shared/FormControls';
import '../../styles/buttons.css';
import '../../styles/formSections.css';

export function DocumentUpload({
  documents,
  pendingFiles,
  deletingDocId,
  error,
  onSelectFiles,
  onChangePendingCategory,
  onUploadSingle,
  onUploadAll,
  onRetryUpload,
  onDiscardPending,
  onRemoveDocument,
}) {
  const inputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState('Supporting_Documents');
  const [previewDoc, setPreviewDoc] = useState(null);

  const handleFilesSelected = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    onSelectFiles(Array.from(fileList), defaultCategory);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const readyOrFailedCount = pendingFiles.filter(
    (item) => item.status === 'ready' || item.status === 'failed'
  ).length;
  const anyUploading = pendingFiles.some((item) => item.status === 'uploading');

  const previewName =
    previewDoc?.documentName || previewDoc?.originalFileName || previewDoc?.name || '';
  const previewType = previewDoc?.fileType || previewDoc?.type || '';
  const previewSize = previewDoc?.fileSize ?? previewDoc?.size ?? 0;
  const previewUrl = previewDoc?.documentUrl || previewDoc?.downloadUrl || '';
  const isPreviewPdf =
    previewType === 'application/pdf' || previewName.toLowerCase().endsWith('.pdf');

  const handleDownloadFile = async (docItem) => {
    const fileName = docItem.documentName || docItem.originalFileName || docItem.name || 'document';
    const rawUrl = docItem.documentUrl || docItem.downloadUrl || '';
    if (!rawUrl) return;
    const downloadUrl =
      docItem.storageProvider === 'cloudinary' ? buildCloudinaryDownloadUrl(rawUrl) : rawUrl;
    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Direct download unavailable');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div>
      <SectionHeader
        number="06"
        title="Document Attachments"
        subtitle="Select corporate or supporting documents (PDF, JPG, JPEG, PNG up to 10 MB), choose their folder category, and upload securely."
      />

      <div className="row between" style={{ marginBottom: '.9rem' }}>
        <div className="row">
          <label
            htmlFor="doc-category-select"
            style={{ fontSize: '.85rem', fontWeight: 600, color: 'var(--muted)' }}
          >
            Default Storage Folder:
          </label>
          <select
            id="doc-category-select"
            className="input"
            style={{ width: 'auto', minWidth: 220, padding: '.48rem .75rem' }}
            value={defaultCategory}
            onChange={(e) => setDefaultCategory(e.target.value)}
          >
            {DOCUMENT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label} ({cat.value})
              </option>
            ))}
          </select>
        </div>

        {readyOrFailedCount > 0 && (
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={onUploadAll}
            disabled={anyUploading}
          >
            {anyUploading ? <Loader2 size={14} className="ctfn-spin" /> : <Upload size={14} />}
            <span>Upload Selected ({readyOrFailedCount})</span>
          </button>
        )}
      </div>

      <div
        className={`dropzone ${isDragOver ? 'dragover' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Select supporting documents"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={UPLOAD_POLICY.acceptAttribute}
          style={{ display: 'none' }}
          onChange={(e) => handleFilesSelected(e.target.files)}
        />

        <UploadCloud size={36} color="#22D3EE" style={{ marginBottom: 8 }} />
        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
          Select Files &mdash; Drag &amp; drop or click to browse
        </div>
        <small>
          Supported formats: <strong style={{ color: 'var(--gold)' }}>PDF, JPG, JPEG, PNG</strong>{' '}
          &middot; Max size:{' '}
          <strong style={{ color: 'var(--gold)' }}>{UPLOAD_POLICY.maxFileSizeLabel}</strong>
        </small>
      </div>

      {error && (
        <div style={{ marginTop: '.75rem' }}>
          <FieldError message={error} />
        </div>
      )}

      {pendingFiles.length > 0 && (
        <div className="file-list" aria-label="Selected files ready for upload">
          <span className="eyebrow" style={{ color: 'var(--cyan)' }}>
            Selected Files Queue ({pendingFiles.length})
          </span>

          {pendingFiles.map((item) => {
            const isItemPdf =
              item.file.type === 'application/pdf' ||
              item.file.name.toLowerCase().endsWith('.pdf');

            return (
              <div
                key={item.tempId}
                className={`file-item ${
                  item.status === 'failed'
                    ? 'failed'
                    : item.status === 'uploading'
                      ? 'uploading'
                      : ''
                }`}
              >
                <div className="file-meta">
                  <div className="file-icon">
                    {item.status === 'uploading' ? (
                      <Loader2 size={18} className="ctfn-spin" />
                    ) : isItemPdf ? (
                      <FileText size={18} />
                    ) : (
                      <FileImage size={18} />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="file-name">{item.file.name}</div>
                    <div className="file-sub">
                      <span>{formatFileSize(item.file.size)}</span>
                      <span>{item.file.type || (isItemPdf ? 'application/pdf' : 'image')}</span>
                      {item.status === 'ready' && (
                        <span style={{ color: 'var(--gold)' }}>Selected &mdash; Ready to Upload</span>
                      )}
                      {item.status === 'uploading' && (
                        <span style={{ color: 'var(--cyan)' }}>
                          Uploading to Cloudinary... {item.progress}%
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span style={{ color: 'var(--bad)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <AlertCircle size={12} />
                          Upload Failed
                        </span>
                      )}
                    </div>

                    {item.status === 'uploading' && (
                      <div className="progress" style={{ marginTop: 6 }}>
                        <div style={{ width: `${item.progress}%` }} />
                      </div>
                    )}

                    {item.status === 'failed' && item.error && (
                      <div className="err" style={{ marginTop: 4 }}>
                        {item.error}
                      </div>
                    )}
                  </div>
                </div>

                <div className="row" style={{ gap: '.5rem' }}>
                  <select
                    aria-label={`Folder category for ${item.file.name}`}
                    className="input"
                    style={{ width: 'auto', padding: '.38rem .65rem', fontSize: '.82rem' }}
                    value={item.category}
                    disabled={item.status === 'uploading'}
                    onChange={(e) => onChangePendingCategory(item.tempId, e.target.value)}
                  >
                    {DOCUMENT_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>

                  {item.status === 'ready' && (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => onUploadSingle(item.tempId)}
                    >
                      <Upload size={14} />
                      <span>Upload File</span>
                    </button>
                  )}

                  {item.status === 'failed' && (
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => onRetryUpload(item.tempId)}
                    >
                      <RotateCcw size={14} />
                      <span>Retry Upload</span>
                    </button>
                  )}

                  {item.status !== 'uploading' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDiscardPending(item.tempId)}
                      aria-label={`Discard ${item.file.name}`}
                    >
                      <X size={14} />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {documents.length > 0 && (
        <div className="file-list" aria-label="Uploaded documents">
          <span className="eyebrow">Uploaded Documents ({documents.length})</span>

          {documents.map((docItem) => {
            const name =
              docItem.documentName || docItem.originalFileName || docItem.name || 'Document';
            const size = docItem.fileSize ?? docItem.size ?? 0;
            const type = docItem.fileType || docItem.type || '';
            const docUrl = docItem.documentUrl || docItem.downloadUrl || '';
            const isDocPdf = type === 'application/pdf' || name.toLowerCase().endsWith('.pdf');
            const isDeleting = deletingDocId === docItem.id;

            return (
              <div key={docItem.id} className="file-item">
                <div className="file-meta">
                  <div className="file-icon">
                    {isDocPdf ? <FileText size={18} /> : <FileImage size={18} />}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="file-name">{name}</div>
                    <div className="file-sub">
                      <span>{formatFileSize(size)}</span>
                      <span>{isDocPdf ? 'PDF Document' : 'Image Attachment'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <FolderOpen size={12} color="#EAB308" />
                        {docItem.category || 'Supporting_Documents'}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: 'var(--emerald)',
                        }}
                      >
                        <CheckCircle2 size={12} />
                        Uploaded to Cloudinary
                      </span>
                    </div>
                  </div>
                </div>

                <div className="row" style={{ gap: '.5rem' }}>
                  {docUrl && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setPreviewDoc(docItem)}
                        disabled={isDeleting}
                      >
                        <Eye size={14} />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleDownloadFile(docItem)}
                        disabled={isDeleting}
                      >
                        <Download size={14} />
                        <span>Download</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onRemoveDocument(docItem)}
                    disabled={isDeleting}
                    aria-label={`Remove ${name}`}
                  >
                    {isDeleting ? <Loader2 size={14} className="ctfn-spin" /> : <Trash2 size={14} />}
                    <span>{isDeleting ? 'Removing...' : 'Remove'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewDoc && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewName}`}
          onClick={() => setPreviewDoc(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ fontSize: '.98rem', fontWeight: 700, color: 'var(--text)' }}>
                  {previewName}
                </div>
                <small>
                  {formatFileSize(previewSize)} &middot; {previewType}
                </small>
              </div>
              <div className="row" style={{ gap: '.5rem' }}>
                {previewUrl && (
                  <>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                    >
                      <ExternalLink size={14} />
                      <span>Open</span>
                    </a>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleDownloadFile(previewDoc)}
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setPreviewDoc(null)}
                >
                  <X size={15} />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div className="modal-body">
              {isPreviewPdf ? (
                <iframe title={previewName} src={previewUrl} className="preview-frame" />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewName}
                  style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: 12 }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
