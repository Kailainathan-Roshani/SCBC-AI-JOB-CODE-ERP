const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export async function uploadAttachmentFile(applicationId, file, onProgress) {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("Cloudinary configuration missing");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", `form15/${applicationId}/attachments`);

  if (onProgress) onProgress(10);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error?.message || "Upload failed");
  }

  if (onProgress) onProgress(100);

  const extension = file.name.split('.').pop()?.toLowerCase();
  const mimeType = file.type || {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
  }[extension] || 'application/octet-stream';

  return {
    storagePath: result.public_id,
    downloadUrl: result.secure_url,
    fileName: file.name,
    fileSize: file.size,
    mimeType,
  };
}

export async function deleteAttachmentFile(storagePath) {
  if (!storagePath) return;
  throw new Error("File deletion requires a secure backend.");
}