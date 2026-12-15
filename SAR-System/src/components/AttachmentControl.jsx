import { useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Link2, Paperclip, Trash2, Eye } from 'lucide-react';
import {
  MAX_INLINE_FILE_BYTES,
  MAX_TOTAL_INLINE_BYTES,
  createEmptyAttachment,
  formatBytes,
  hasAttachmentContent,
  openOrDownloadAttachment,
  readFileAsDataUrl,
} from '../utils/fileHelper';

export default function AttachmentControl({
  label,
  value,
  onChange,
  totalInlineBytes = 0,
  error = '',
  compact = false,
}) {
  const att = value || createEmptyAttachment();
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef(null);

  const activeMode = att.mode && att.mode !== 'none' ? att.mode : 'file';

  const setMode = (nextMode) => {
    setLocalError('');
    if (nextMode === att.mode) return;
    onChange({
      ...createEmptyAttachment(),
      mode: nextMode,
    });
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLocalError('');

    if (file.size > MAX_INLINE_FILE_BYTES) {
      setLocalError(
        `File "${file.name}" is ${formatBytes(file.size)}. Maximum allowed per inline file is 150 KB (Spark Free Plan).`
      );
      return;
    }

    const previousSize = att.mode === 'file' ? Number(att.fileSize) || 0 : 0;
    const projectedTotal = totalInlineBytes - previousSize + file.size;
    if (projectedTotal > MAX_TOTAL_INLINE_BYTES) {
      setLocalError(
        `Adding this file (${formatBytes(file.size)}) would bring total inline storage to ${formatBytes(
          projectedTotal
        )}, exceeding the 650 KB limit. Use a Free Cloud Link instead.`
      );
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChange({
        ...createEmptyAttachment(),
        mode: 'file',
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        dataUrl,
      });
    } catch (err) {
      setLocalError(err.message || 'Could not read file.');
    }
  };

  const handleClear = () => {
    setLocalError('');
    onChange(createEmptyAttachment());
  };

  const displayError = localError || error;

  return (
    <div className={`field ${displayError ? 'has-error' : ''}`}>
      {label && <label>{label}</label>}
      <div className="attach-box">
        <div className="row between" style={{ gap: '.5rem' }}>
          <div className="attach-tabs">
            <button
              type="button"
              className={`attach-tab ${activeMode === 'file' ? 'active' : ''}`}
              onClick={() => setMode('file')}
            >
              <Paperclip size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
              Inline File (&le;150 KB)
            </button>
            <button
              type="button"
              className={`attach-tab ${activeMode === 'link' ? 'active' : ''}`}
              onClick={() => setMode('link')}
            >
              <Link2 size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
              Free Cloud Link
            </button>
            <button
              type="button"
              className={`attach-tab ${activeMode === 'ref' ? 'active' : ''}`}
              onClick={() => setMode('ref')}
            >
              <FileText size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
              Doc Ref No.
            </button>
          </div>
          {hasAttachmentContent(att) && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={handleClear}
              title="Remove attachment"
            >
              <Trash2 size={13} /> Remove
            </button>
          )}
        </div>

        {activeMode === 'file' && (
          <div className="attach-file-row">
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <div className="attach-meta">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={13} /> {att.dataUrl ? 'Replace File' : 'Choose File'}
              </button>
              <small>
                {att.fileName
                  ? `${att.fileName} (${formatBytes(att.fileSize)})`
                  : compact
                    ? 'Optional file (<=150 KB)'
                    : 'Optional inline file stored in Firestore (<=150 KB)'}
              </small>
            </div>
            {att.dataUrl && (
              <div className="row" style={{ gap: '.4rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => openOrDownloadAttachment(att, false)}
                  title="View attachment"
                >
                  <Eye size={13} /> View
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => openOrDownloadAttachment(att, true)}
                  title="Download attachment"
                >
                  <Download size={13} /> Download
                </button>
              </div>
            )}
          </div>
        )}

        {activeMode === 'link' && (
          <div className="row" style={{ gap: '.5rem' }}>
            <input
              type="text"
              placeholder="https://drive.google.com/... or free cloud share URL"
              value={att.url || ''}
              onChange={(e) =>
                onChange({
                  ...createEmptyAttachment(),
                  mode: 'link',
                  url: e.target.value,
                })
              }
              style={{ flex: 1 }}
            />
            {att.url?.trim() && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => openOrDownloadAttachment(att, false)}
                title="Open link in new tab"
              >
                <ExternalLink size={13} /> View
              </button>
            )}
          </div>
        )}

        {activeMode === 'ref' && (
          <div className="form-grid" style={{ gap: '.6rem' }}>
            <input
              type="text"
              placeholder="Document Reference No. (e.g. DOC-2026-014)"
              value={att.refNo || ''}
              onChange={(e) =>
                onChange({
                  ...att,
                  mode: 'ref',
                  refNo: e.target.value,
                })
              }
            />
            <input
              type="text"
              placeholder="Optional description or filing cabinet ref"
              value={att.note || ''}
              onChange={(e) =>
                onChange({
                  ...att,
                  mode: 'ref',
                  note: e.target.value,
                })
              }
            />
          </div>
        )}
      </div>
      {displayError && <p className="err">{displayError}</p>}
    </div>
  );
}
