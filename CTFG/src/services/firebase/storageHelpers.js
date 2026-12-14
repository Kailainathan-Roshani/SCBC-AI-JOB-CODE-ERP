
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
];

export const validateUploadFile = (file, { imagesOnly = false } = {}) => {
  if (!file) return 'Please select a file to upload.';

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File "${file.name}" exceeds the 10 MB maximum limit.`;
  }

  const allowed = imagesOnly ? ALLOWED_IMAGE_TYPES : ALLOWED_DOCUMENT_TYPES;

  if (!allowed.includes(file.type)) {
    return imagesOnly
      ? 'Unsupported image format. Allowed: PNG, JPG, WEBP, SVG.'
      : 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, DOC/DOCX, XLSX, CSV.';
  }

  return null;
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

  const validationError = validateUploadFile(file, { imagesOnly });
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
