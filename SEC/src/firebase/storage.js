
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

/**
 * Upload document to Cloudinary through the Express backend.
 */
export async function uploadFileToStorage(
  file,
  folder = "documents",
  onProgress
) {
  if (!file) {
    throw new Error("No file selected");
  }

  const maxSize = 10 * 1024 * 1024;

  if (file.size > maxSize) {
    throw new Error("File size exceeds 10MB limit");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", String(folder || "general"));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("POST", `${API_BASE_URL}/api/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        const percent = Math.round(
          (event.loaded / event.total) * 100
        );
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let response;

      try {
        response = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error("Invalid server response"));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300 || !response.success) {
        reject(
          new Error(response.message || "Cloudinary upload failed")
        );
        return;
      }

      resolve({
        fileName: response.fileName,
        mimeType: response.mimeType,
        fileSize: response.fileSize,
        storagePath: response.storagePath,
        downloadUrl: response.downloadUrl,
        resourceType: response.resourceType,
      });
    };

    xhr.onerror = () => {
      reject(new Error("Cannot connect to Cloudinary backend"));
    };

    xhr.onabort = () => {
      reject(new Error("Upload cancelled"));
    };

    xhr.send(formData);
  });
}

/**
 * Delete a Cloudinary document.
 */
export async function deleteFileFromStorage(
  filePath,
  resourceType = "raw"
) {
  if (!filePath) return;

  const response = await fetch(`${API_BASE_URL}/api/files`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      storagePath: filePath,
      resourceType,
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Cloudinary delete failed");
  }

  return result;
}
