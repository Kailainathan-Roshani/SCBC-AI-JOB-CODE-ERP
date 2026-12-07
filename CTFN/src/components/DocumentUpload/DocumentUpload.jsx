import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  FileText,
  FolderOpen,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  UploadCloud,
  ExternalLink,
  X,
} from 'lucide-react';
import { UPLOAD_POLICY } from '../../config/formSchema';
import {
  DOCUMENT_CATEGORIES,
  buildCloudinaryDownloadUrl,
  formatFileSize,
} from '../../services/storageService';
import { FieldError, SectionHeader } from '../shared/FormControls';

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

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <label
            htmlFor="doc-category-select"
            style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}
          >
            Default Storage Folder:
          </label>
          <select
            id="doc-category-select"
            className="ctfn-select"
            style={{ width: 'auto', minWidth: 220, padding: '8px 12px' }}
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
            className="ctfn-btn ctfn-btn--primary ctfn-btn--sm"
            onClick={onUploadAll}
            disabled={anyUploading}
          >
            {anyUploading ? <Loader2 size={14} className="ctfn-spin" /> : <Upload size={14} />}
            <span>Upload Selected ({readyOrFailedCount})</span>
          </button>
        )}
      </div>

      <div
        className={`ctfn-dropzone ${isDragOver ? 'is-dragover' : ''}`}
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

        <UploadCloud size={38} color="#22d3ee" style={{ marginBottom: 10 }} />
        <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginBottom: 4 }}>
          Select Files — Drag &amp; drop or click to browse
        </div>
        <div style={{ fontSize: 13, color: '#94a3b8' }}>
          Supported formats: <strong style={{ color: '#f3d778' }}>PDF, JPG, JPEG, PNG</strong>{' '}
          &middot; Max size:{' '}
          <strong style={{ color: '#f3d778' }}>{UPLOAD_POLICY.maxFileSizeLabel}</strong>
        </div>
      </div>

      {error && (
        <div style={{ marginTop: 12 }}>
          <FieldError message={error} />
        </div>
      )}

      {/* Selected / Pending / Failed Upload Queue */}
      {pendingFiles.length > 0 && (
        <div className="ctfn-file-list" aria-label="Selected files ready for upload">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#22d3ee', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Selected Files Queue ({pendingFiles.length})
          </div>

          {pendingFiles.map((item) => {
            const isItemPdf =
              item.file.type === 'application/pdf' ||
              item.file.name.toLowerCase().endsWith('.pdf');

            return (
              <div
                key={item.tempId}
                className="ctfn-file-item"
                style={
                  item.status === 'failed'
                    ? { borderColor: 'var(--border-error)' }
                    : item.status === 'uploading'
                      ? { borderColor: 'var(--border-cyan)' }
                      : undefined
                }
              >
                <div className="ctfn-file-meta">
                  <div className="ctfn-file-icon">
                    {item.status === 'uploading' ? (
                      <Loader2 size={18} className="ctfn-spin" />
                    ) : isItemPdf ? (
                      <FileText size={18} />
                    ) : (
                      <FileImage size={18} />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="ctfn-file-name">{item.file.name}</div>
                    <div className="ctfn-file-sub">
                      <span>{formatFileSize(item.file.size)}</span>
                      <span>{item.file.type || (isItemPdf ? 'application/pdf' : 'image')}</span>
                      {item.status === 'ready' && (
                        <span style={{ color: '#f3d778' }}>Selected — Ready to Upload</span>
                      )}
                      {item.status === 'uploading' && (
                        <span style={{ color: '#22d3ee' }}>
                          Uploading to Cloudinary... {item.progress}%
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: '#fda4af',
                          }}
                        >
                          <AlertCircle size={12} />
                          Upload Failed
                        </span>
                      )}
                    </div>

                    {item.status === 'uploading' && (
                      <div className="ctfn-upload-progress">
                        <div
                          className="ctfn-upload-progress-fill"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    {item.status === 'failed' && item.error && (
                      <div style={{ fontSize: 12, color: '#fda4af', marginTop: 6 }}>
                        {item.error}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <select
                    aria-label={`Folder category for ${item.file.name}`}
                    className="ctfn-select"
                    style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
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
                      className="ctfn-btn ctfn-btn--primary ctfn-btn--sm"
                      onClick={() => onUploadSingle(item.tempId)}
                    >
                      <Upload size={14} />
                      <span>Upload File</span>
                    </button>
                  )}

                  {item.status === 'failed' && (
                    <button
                      type="button"
                      className="ctfn-btn ctfn-btn--gold ctfn-btn--sm"
                      onClick={() => onRetryUpload(item.tempId)}
                    >
                      <RotateCcw size={14} />
                      <span>Retry Upload</span>
                    </button>
                  )}

                  {item.status !== 'uploading' && (
                    <button
                      type="button"
                      className="ctfn-btn ctfn-btn--danger-ghost"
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

      {/* Uploaded Documents Persisted in Cloudinary + Cloud Firestore */}
      {documents.length > 0 && (
        <div className="ctfn-file-list" aria-label="Uploaded documents">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#34d399', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Uploaded Documents ({documents.length})
          </div>

          {documents.map((docItem) => {
            const name =
              docItem.documentName || docItem.originalFileName || docItem.name || 'Document';
            const size = docItem.fileSize ?? docItem.size ?? 0;
            const type = docItem.fileType || docItem.type || '';
            const docUrl = docItem.documentUrl || docItem.downloadUrl || '';
            const isDocPdf = type === 'application/pdf' || name.toLowerCase().endsWith('.pdf');
            const isDeleting = deletingDocId === docItem.id;

            return (
              <div key={docItem.id} className="ctfn-file-item">
                <div className="ctfn-file-meta">
                  <div className="ctfn-file-icon">
                    {isDocPdf ? <FileText size={18} /> : <FileImage size={18} />}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="ctfn-file-name">{name}</div>
                    <div className="ctfn-file-sub">
                      <span>{formatFileSize(size)}</span>
                      <span>{isDocPdf ? 'PDF Document' : 'Image Attachment'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <FolderOpen size={12} color="#f3d778" />
                        {docItem.category || 'Supporting_Documents'}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          color: '#34d399',
                        }}
                      >
                        <CheckCircle2 size={12} />
                        Uploaded to Cloudinary
                      </span>
                    </div>
                    {(docItem.publicId || docItem.storagePath) && (
                      <div
                        className="ctfn-mono"
                        style={{
                          fontSize: 11,
                          color: '#64748b',
                          marginTop: 4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={docItem.publicId || docItem.storagePath}
                      >
                        {docItem.publicId || docItem.storagePath}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {docUrl && (
                    <>
                      <button
                        type="button"
                        className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
                        onClick={() => setPreviewDoc(docItem)}
                        disabled={isDeleting}
                      >
                        <Eye size={14} />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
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
                    className="ctfn-btn ctfn-btn--danger-ghost"
                    onClick={() => onRemoveDocument(docItem)}
                    disabled={isDeleting}
                    aria-label={`Remove ${name}`}
                  >
                    {isDeleting ? (
                      <Loader2 size={14} className="ctfn-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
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
          className="ctfn-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewName}`}
          onClick={() => setPreviewDoc(null)}
        >
          <div className="ctfn-modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="ctfn-modal-header">
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                  {previewName}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {formatFileSize(previewSize)} &middot; {previewType}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {previewUrl && (
                  <>
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
                      style={{ textDecoration: 'none' }}
                    >
                      <ExternalLink size={14} />
                      <span>Open</span>
                    </a>
                    <button
                      type="button"
                      className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
                      onClick={() => handleDownloadFile(previewDoc)}
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="ctfn-btn ctfn-btn--secondary ctfn-btn--sm"
                  onClick={() => setPreviewDoc(null)}
                >
                  <X size={15} />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div className="ctfn-modal-body">
              {isPreviewPdf ? (
                <iframe
                  title={previewName}
                  src={previewUrl}
                  style={{ width: '100%', height: '65vh', border: 'none', borderRadius: 8 }}
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewName}
                  style={{ maxWidth: '100%', maxHeight: '65vh', borderRadius: 8 }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
