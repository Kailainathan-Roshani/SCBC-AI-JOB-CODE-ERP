import { useRef } from 'react';
import { ExternalLink, Paperclip, Trash2, Upload } from 'lucide-react';
import { validateAttachmentFile } from '../../services/storageService';
import { showError } from '../../utils/alerts';

export default function FileUploadField({
  label = 'Supporting Document / Receipt (Optional)',
  file,
  existingUrl = '',
  existingName = '',
  onFileSelect,
  onClearExisting,
  accept = '.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xlsx,.csv',
  className = '',
}) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const error = validateAttachmentFile(selected);
    if (error) {
      showError('Invalid Attachment', error);
      e.target.value = '';
      return;
    }
    onFileSelect(selected);
  };

  const displayName = file?.name || existingName || 'No file attached';

  return (
    <div className={`field-group ${className}`}>
      <label className="field-label">
        <span>{label}</span>
        <span className="field-hint">Firebase Storage • Max 10 MB</span>
      </label>

      <div className="upload-box">
        <div className="upload-box-info">
          <Paperclip size={16} color="var(--accent-gold-bright)" style={{ flexShrink: 0 }} />
          <span className="upload-filename" title={displayName}>
            {displayName}
          </span>
        </div>

        <div className="upload-actions">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleChange}
            style={{ display: 'none' }}
          />

          {existingUrl && !file && (
            <a
              href={existingUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm"
              title="Open attached document"
            >
              <ExternalLink size={14} />
              Open
            </a>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} />
            {file || existingUrl ? 'Replace' : 'Upload'}
          </button>

          {(file || existingUrl) && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (inputRef.current) inputRef.current.value = '';
                onFileSelect(null);
                if (onClearExisting) onClearExisting();
              }}
              title="Remove attachment"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
