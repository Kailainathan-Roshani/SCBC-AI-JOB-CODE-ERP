export const DEFAULT_MAX_DOCUMENT_SIZE_MB = 15;

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'doc',
  'docx',
  'xls',
  'xlsx',
]);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

export function isValidPhone(phone) {
  if (!phone) return true;
  return /^[+]?[\d\s().-]{6,22}$/.test(String(phone).trim());
}

export function isValidUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateDocumentFile(file, maxSizeMb = DEFAULT_MAX_DOCUMENT_SIZE_MB) {
  if (!file) {
    return { valid: false, error: 'Please select a file to upload.' };
  }

  const name = String(file.name || '');
  const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const maxBytes = maxSizeMb * 1024 * 1024;

  if (file.size <= 0) {
    return { valid: false, error: 'The selected file is empty (0 bytes).' };
  }

  if (file.size > maxBytes) {
    return { valid: false, error: `File size exceeds the ${maxSizeMb} MB limit.` };
  }

  const mime = String(file.type || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension) && !ALLOWED_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, DOC, DOCX, XLS, XLSX.',
    };
  }

  return { valid: true, extension: extension || 'bin' };
}

export function isPreviewablePdf(docRecord) {
  const mime = String(docRecord?.mimeType || '').toLowerCase();
  const ext = String(docRecord?.fileType || '').toLowerCase();
  const name = String(docRecord?.fileName || '').toLowerCase();
  return mime === 'application/pdf' || ext === 'pdf' || name.endsWith('.pdf');
}

export function isPreviewableImage(docRecord) {
  const mime = String(docRecord?.mimeType || '').toLowerCase();
  const ext = String(docRecord?.fileType || '').toLowerCase();
  return mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext);
}
