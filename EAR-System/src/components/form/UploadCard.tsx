import React, { useRef, useState } from 'react';
import { FiCheckCircle, FiExternalLink, FiFile, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { StoredFileLink } from '../ui/StoredFileLink';
import { uploadFileToStorage, validateUploadFile } from '../../utils/earHelpers';

interface UploadCardProps {
  title: string;
  fieldNumber: number;
  accept: string;
  allowExcel?: boolean;
  multiple?: boolean;
  earRef: string;
  storageFileName: string;
  value?: string | string[];
  disabled?: boolean;
  onUploaded: (
    urlOrUrls: string | string[],
    fileMeta: {
      fileName: string;
      contentType: string;
      size: number;
      storagePath: string;
      downloadUrl: string;
    }
  ) => void;
  onRemove?: (urlToRemove?: string) => void;
}

export const UploadCard: React.FC<UploadCardProps> = ({
  title,
  fieldNumber,
  accept,
  allowExcel = false,
  multiple = false,
  earRef,
  storageFileName,
  value,
  disabled = false,
  onUploaded,
  onRemove,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existingUrls = Array.isArray(value) ? value : value ? [value] : [];

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setError(null);
    setUploading(true);

    try {
      const safeRef = earRef || `TEMP-${Date.now()}`;
      const uploadedUrls: string[] = [];

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const validationError = validateUploadFile(file, allowExcel);
        if (validationError) {
          setError(validationError);
          setUploading(false);
          return;
        }

        const storagePath = multiple
          ? `ear/${safeRef}/supporting/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
          : `ear/${safeRef}/${storageFileName}`;

        const downloadUrl = await uploadFileToStorage(
          storagePath,
          file,
          'system',
          safeRef,
          file.type
        );

        uploadedUrls.push(downloadUrl);

        if (multiple) {
          const nextList = [...existingUrls, ...uploadedUrls];
          onUploaded(nextList, {
            fileName: file.name,
            contentType: file.type || 'application/octet-stream',
            size: file.size,
            storagePath,
            downloadUrl,
          });
        } else {
          onUploaded(downloadUrl, {
            fileName: file.name,
            contentType: file.type || 'application/octet-stream',
            size: file.size,
            storagePath,
            downloadUrl,
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload file.');
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="grid">
      <div className="upload-card">
        <div className="upload-icon" aria-hidden="true">
          <FiUploadCloud />
        </div>
        <div>
          <strong>
            {fieldNumber}. {title}
          </strong>
          <small>
            {allowExcel ? 'PDF or Excel (.xls, .xlsx)' : 'PDF only'} · Max 10 MB
          </small>
          {existingUrls.length > 0 ? (
            <small className="text-good">
              <FiCheckCircle aria-hidden="true" /> Uploaded ({existingUrls.length})
            </small>
          ) : (
            <small>Not uploaded yet</small>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          disabled={disabled || uploading}
          onChange={(e) => handleFiles(e.target.files)}
          aria-label={`Upload ${title}`}
        />

        <button
          type="button"
          className="btn btn-sm"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          <FiUploadCloud aria-hidden="true" />
          <span>
            {uploading
              ? 'Uploading...'
              : existingUrls.length > 0
              ? 'Replace / Add'
              : 'Upload'}
          </span>
        </button>
      </div>

      {existingUrls.length > 0 ? (
        <div className="grid">
          {existingUrls.map((url, idx) => (
            <div key={`${url}-${idx}`} className="row between">
              <StoredFileLink url={url} className="row">
                <FiFile aria-hidden="true" />
                <span>{multiple ? `Supporting Document ${idx + 1}` : title}</span>
                <FiExternalLink aria-hidden="true" />
              </StoredFileLink>
              {onRemove && !disabled ? (
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => onRemove(url)}
                  aria-label={`Remove ${title}`}
                >
                  <FiTrash2 />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {error ? (
        <div className="err" role="alert">
          {error}
        </div>
      ) : null}
    </div>
  );
};
