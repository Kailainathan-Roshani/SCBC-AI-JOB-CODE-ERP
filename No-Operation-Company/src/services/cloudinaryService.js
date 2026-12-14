import { UPLOAD_POLICY } from '../config/formSchema';
import { getCurrentUserId } from '../firebase/firebaseConfig';

export const DOCUMENT_CATEGORIES = [
  { value: 'Company_Documents', label: 'Company Documents' },
  { value: 'Supporting_Documents', label: 'Supporting Documents' },
];

export function getCloudinaryConfig() {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  const folder = (import.meta.env.VITE_CLOUDINARY_UPLOAD_FOLDER || 'ctfn/applications').trim();

  const missing = [];
  if (!cloudName) missing.push('VITE_CLOUDINARY_CLOUD_NAME');
  if (!uploadPreset) missing.push('VITE_CLOUDINARY_UPLOAD_PRESET');

  return {
    configured: missing.length === 0,
    missingKeys: missing,
    cloudName,
    uploadPreset,
    folder,
  };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const lowerName = (file.name || '').toLowerCase();
  const hasValidExt = UPLOAD_POLICY.allowedExtensions.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = UPLOAD_POLICY.allowedMimeTypes.includes(file.type);

  if (!hasValidExt || (file.type && !hasValidMime)) {
    return {
      valid: false,
      error: `Unsupported file format for "${file.name}". Allowed formats: PDF, JPG, JPEG, PNG.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 bytes) and cannot be uploaded.`,
    };
  }

  if (file.size > UPLOAD_POLICY.maxFileSizeBytes) {
    return {
      valid: false,
      error: `"${file.name}" (${formatFileSize(file.size)}) exceeds the ${UPLOAD_POLICY.maxFileSizeLabel} maximum size limit.`,
    };
  }

  return { valid: true, error: null };
}

function resolveContentType(file) {
  if (file.type) return file.type;
  const lower = (file.name || '').toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  return 'image/jpeg';
}

export function buildCloudinaryDownloadUrl(documentUrl) {
  if (!documentUrl || typeof documentUrl !== 'string') return '';
  if (documentUrl.includes('/upload/') && !documentUrl.includes('/upload/fl_attachment')) {
    return documentUrl.replace('/upload/', '/upload/fl_attachment/');
  }
  return documentUrl;
}

export function uploadDocumentToCloudinary({
  applicationId,
  referenceNumber,
  file,
  category = 'Supporting_Documents',
  userId,
  onProgress,
}) {
  const validation = validateUploadFile(file);
  if (!validation.valid) {
    return Promise.reject(new Error(validation.error));
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return Promise.reject(
      new Error('Upload failed: No internet connection detected. Check your network and retry.')
    );
  }

  const { configured, missingKeys, cloudName, uploadPreset, folder } = getCloudinaryConfig();
  if (!configured) {
    return Promise.reject(
      new Error(`Cloudinary is not configured. Missing environment variables: ${missingKeys.join(', ')}.`)
    );
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`;
  const contentType = resolveContentType(file);
  const resolvedUserId = userId || getCurrentUserId();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let lastPct = -1;

    const emitProgress = (pct) => {
      if (onProgress && pct !== lastPct) {
        lastPct = pct;
        onProgress(pct);
      }
    };

    xhr.open('POST', endpoint, true);
    xhr.timeout = 60000;

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        emitProgress(pct);
      }
    });

    xhr.addEventListener('load', () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) {
        emitProgress(100);
        const uploadDate = data.created_at || new Date().toISOString();
        resolve({
          id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          documentName: file.name,
          documentUrl: data.secure_url,
          fileType: contentType,
          fileSize: file.size,
          uploadDate,
          userId: resolvedUserId,
          applicationId: applicationId || '',
          publicId: data.public_id || '',
          resourceType: data.resource_type || '',
          category,
          submissionReferenceId: referenceNumber || applicationId || '',
          storageProvider: 'cloudinary',
        });
        return;
      }

      const apiMsg = data?.error?.message || `HTTP ${xhr.status} upload error`;
      reject(new Error(`Cloudinary upload failed for "${file.name}": ${apiMsg}`));
    });

    xhr.addEventListener('error', () => {
      reject(
        new Error(
          `Network error while uploading "${file.name}" to Cloudinary. Check your connection and retry.`
        )
      );
    });

    xhr.addEventListener('timeout', () => {
      reject(
        new Error(`Upload timed out for "${file.name}". Please check your network and retry.`)
      );
    });

    xhr.addEventListener('abort', () => {
      reject(new Error(`Upload was canceled for "${file.name}".`));
    });

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    if (folder) {
      formData.append('folder', folder);
    }

    xhr.send(formData);
  });
}
