
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
];

export const validateUploadFile = (file, { imagesOnly = false } = {}) => {
  if (!file) return 'Please select a file to upload.';

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File "${file.name}" exceeds the 10 MB maximum limit.`;
  }

  const extension = String(file.name || '').split('.').pop().toLowerCase();
  const expectedType = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }[extension];
  const allowed = imagesOnly ? ALLOWED_IMAGE_TYPES : ALLOWED_DOCUMENT_TYPES;

  if (!expectedType || !allowed.includes(expectedType) || file.type !== expectedType) {
    return imagesOnly
      ? 'Unsupported image format. Allowed: JPG and PNG.'
      : 'Unsupported file type or extension mismatch. Allowed: PDF, JPG, and PNG.';
  }

  return null;
};

export const validateReadableUploadFile = async (file, options = {}) => {
  const basicError = validateUploadFile(file, options);
  if (basicError) return basicError;
  try {
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const extension = String(file.name || '').split('.').pop().toLowerCase();
    const signatures = {
      pdf: (data) => data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46,
      png: (data) => data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47,
      jpg: (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
      jpeg: (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
    };
    if (!signatures[extension]?.(bytes)) return 'The selected file is unreadable or its contents do not match its format.';
    return null;
  } catch {
    return 'The selected file could not be read. Choose another file.';
  }
};

export const uploadFileToStorage = async (
  file,
  basePath,
  { imagesOnly = false, onProgress } = {}
) => {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error(
      'Cloudinary is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to .env.'
    );
  }

  const validationError = await validateReadableUploadFile(file, { imagesOnly });
  if (validationError) throw new Error(validationError);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', `ctfg/${basePath || 'documents'}`);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let result;

      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error('Invalid response from Cloudinary.'));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(result.error?.message || 'Cloudinary upload failed.'));
        return;
      }

      resolve({
        storagePath: result.public_id,
        publicId: result.public_id,
        downloadUrl: result.secure_url,
        fileName: file.name,
        fileSize: file.size,
        contentType: file.type,
        resourceType: result.resource_type,
      });
    };

    xhr.onerror = () => reject(new Error('Network error during Cloudinary upload.'));
    xhr.onabort = () => reject(new Error('Cloudinary upload was cancelled.'));

    xhr.send(formData);
  });
};

// Cloudinary deletion requires a secure server-side API.
// This placeholder does not delete the remote file.
export const deleteFileFromStorage = async (publicId) => {
  if (!publicId) return;

  console.warn(
    'Cloudinary file deletion requires a secure backend API:',
    publicId
  );
};
