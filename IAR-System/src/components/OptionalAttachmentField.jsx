import React, { useRef, useState } from 'react';
import { Download, FileText, Paperclip, Trash2 } from 'lucide-react';

export const MAX_FILE_BYTES = 350 * 1024; // 350 KB raw per file
// Base64 adds ~33% overhead; 600 KB raw (~800 KB base64) stays safely below Firestore's 1,048,576-byte doc limit
export const MAX_TOTAL_INLINE_BYTES = 600 * 1024;

const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export function compressImageDataUrl(dataUrl, maxWidth = 1000, quality = 0.68) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas compression unavailable.'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Invalid image file.'));
    img.src = dataUrl;
  });
}

export function estimateBase64Bytes(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return 0;
  const base64Part = dataUrl.split(',')[1] || '';
  return Math.round((base64Part.length * 3) / 4);
}

export function calculateTotalInlineBytes(record) {
  const docsBytes = (record?.auditRequest?.supportingDocuments || []).reduce(
    (sum, d) => sum + (d?.dataUrl ? Number(d.fileSize) || estimateBase64Bytes(d.dataUrl) : 0),
    0
  );
  const checklistBytes = (record?.auditChecklist || []).reduce(
    (sum, c) =>
      sum +
      (c?.evidence?.dataUrl
        ? Number(c.evidence.fileSize) || estimateBase64Bytes(c.evidence.dataUrl)
        : 0),
    0
  );
  const findingsBytes = (record?.auditFindings || []).reduce(
    (sum, f) =>
      sum +
      (f?.evidence?.dataUrl
        ? Number(f.evidence.fileSize) || estimateBase64Bytes(f.evidence.dataUrl)
        : 0),
    0
  );
  return docsBytes + checklistBytes + findingsBytes;
}

export async function prepareFreePlanAttachment(file, existingInlineBytes = 0) {
  if (!file) {
    throw new Error('No file selected.');
  }

  let dataUrl = await readAsDataUrl(file);
  let finalSize = file.size;
  let finalName = file.name;
  let finalType = file.type || 'application/octet-stream';

  const isImage =
    IMAGE_MIME_TYPES.includes(finalType.toLowerCase()) ||
    /\.(png|jpe?g|webp)$/i.test(file.name);

  // Compress all images > 45 KB so multiple screenshots fit easily within Firestore's 1 MiB limit
  if (isImage && file.size > 45 * 1024) {
    let compressed = await compressImageDataUrl(dataUrl, 1000, 0.68);
    let compressedBytes = estimateBase64Bytes(compressed);

    if (compressedBytes > 110 * 1024) {
      compressed = await compressImageDataUrl(dataUrl, 760, 0.54);
      compressedBytes = estimateBase64Bytes(compressed);
    }

    if (compressedBytes < file.size) {
      dataUrl = compressed;
      finalSize = compressedBytes;
      finalType = 'image/jpeg';
      if (!/\.jpe?g$/i.test(finalName)) {
        finalName = `${finalName.replace(/\.[^.]+$/, '')}.jpg`;
      }
    }
  }

  if (finalSize > MAX_FILE_BYTES) {
    throw new Error(
      `"${file.name}" is ${(finalSize / 1024).toFixed(0)} KB (limit: 350 KB for Firestore Spark Free Plan). Please paste a free Google Drive / OneDrive link instead.`
    );
  }

  if (existingInlineBytes + finalSize > MAX_TOTAL_INLINE_BYTES) {
    throw new Error(
      `Total inline attachments across this request would reach ${((existingInlineBytes + finalSize) / 1024).toFixed(0)} KB (Spark Free Plan limit: ${(MAX_TOTAL_INLINE_BYTES / 1024).toFixed(0)} KB raw to stay inside Firestore's 1 MiB doc limit). Remove an older file or paste a free Google Drive / OneDrive link.`
    );
  }

  return {
    fileName: finalName,
    fileSize: finalSize,
    fileType: finalType,
    dataUrl,
  };
}

export default function OptionalAttachmentField({
  label = 'Evidence (Optional)',
  value,
  existingInlineBytes = 0,
  onChange,
  error,
}) {
  const fileInputRef = useRef(null);
  const [fileError, setFileError] = useState('');

  const current = value || {
    mode: 'none',
    text: '',
    fileName: '',
    fileSize: 0,
    fileType: '',
    dataUrl: '',
  };

  const handleFilePick = async (e) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const currentOwnBytes = current.dataUrl
      ? Number(current.fileSize) || estimateBase64Bytes(current.dataUrl)
      : 0;
    const otherBytes = Math.max(0, existingInlineBytes - currentOwnBytes);

    try {
      const prepared = await prepareFreePlanAttachment(file, otherBytes);
      onChange({
        ...current,
        mode: 'file',
        fileName: prepared.fileName,
        fileSize: prepared.fileSize,
        fileType: prepared.fileType,
        dataUrl: prepared.dataUrl,
      });
    } catch (err) {
      setFileError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const clearFile = () => {
    setFileError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onChange({
      ...current,
      mode: current.text ? 'link' : 'none',
      fileName: '',
      fileSize: 0,
      fileType: '',
      dataUrl: '',
    });
  };

  return (
    <div className={`field full ${error || fileError ? 'has-error' : ''}`}>
      <label>{label}</label>
      

      <input
        type="text"
        placeholder="Optional document reference number or https:// drive link"
        value={current.text || ''}
        onChange={(e) =>
          onChange({
            ...current,
            mode: e.target.value ? 'link' : current.fileName ? 'file' : 'none',
            text: e.target.value,
          })
        }
      />

      <div className="upload-card">
        <div className="upload-icon">
          {current.fileName ? <FileText size={18} /> : <Paperclip size={18} />}
        </div>
        <div>
          <strong>
            {current.fileName
              ? current.fileName
              : 'Optional File Attachment (Images auto-compressed; Docs <= 350 KB)'}
          </strong>
          
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv"
          onChange={handleFilePick}
          style={{ display: 'none' }}
        />

        <div className="row" style={{ gap: '0.45rem' }}>
          {current.dataUrl && (
            <a
              className="btn btn-sm"
              href={current.dataUrl}
              download={current.fileName || 'evidence'}
              title="Download attached file"
            >
              <Download size={14} /> View
            </a>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            {current.fileName ? 'Replace' : 'Choose File'}
          </button>
          {current.fileName && (
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={clearFile}
              title="Remove attachment"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {fileError && <p className="err">{fileError}</p>}
      {error && <p className="err">{error}</p>}
    </div>
  );
}
