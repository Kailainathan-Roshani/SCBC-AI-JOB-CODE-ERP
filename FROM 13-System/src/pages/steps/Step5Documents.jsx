import { useState } from "react";
import { FORM13_DOCUMENT_SLOTS } from "../../utils/form13Validation.js";
import {
  openForm13Document,
  uploadForm13Document,
  validateForm13File,
} from "../../utils/form13Storage.js";

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Step5Documents({
  applicationId,
  documents = {},
  onDocumentUploaded,
  errors = {},
  showToast,
}) {
  const [uploadProgress, setUploadProgress] = useState({});
  const [localErrors, setLocalErrors] = useState({});
  const [openingKey, setOpeningKey] = useState("");

  async function handleFileSelect(slot, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateForm13File(file);
    if (validationError) {
      setLocalErrors((prev) => ({ ...prev, [slot.key]: validationError }));
      if (showToast) showToast(validationError, "error");
      return;
    }

    setLocalErrors((prev) => {
      const copy = { ...prev };
      delete copy[slot.key];
      return copy;
    });
    setUploadProgress((prev) => ({ ...prev, [slot.key]: 0 }));

    try {
      const docRecord = await uploadForm13Document(
        applicationId,
        slot.key,
        file,
        documents,
        (pct) => setUploadProgress((prev) => ({ ...prev, [slot.key]: pct }))
      );
      if (onDocumentUploaded) {
        onDocumentUploaded(slot.key, docRecord);
      }
      if (showToast) showToast(`${file.name} uploaded`, "success");
    } catch (err) {
      const msg = err?.message || "Failed to upload file.";
      setLocalErrors((prev) => ({ ...prev, [slot.key]: msg }));
      if (showToast) showToast(msg, "error");
    } finally {
      setUploadProgress((prev) => {
        const copy = { ...prev };
        delete copy[slot.key];
        return copy;
      });
    }
  }

  async function handleOpen(slotKey, docRecord) {
    setOpeningKey(slotKey);
    try {
      await openForm13Document(applicationId, slotKey, docRecord);
    } catch (err) {
      if (showToast) {
        showToast(err?.message || "Unable to open document", "error");
      }
    } finally {
      setOpeningKey("");
    }
  }

  return (
    <div className="document-grid">
      {FORM13_DOCUMENT_SLOTS.map((slot) => {
        const docRecord = documents[slot.key];
        const hasFile = Boolean(docRecord?.url);
        const progress = uploadProgress[slot.key];
        const isUploading = progress !== undefined;
        const errorMsg = localErrors[slot.key] || errors[slot.key];

        return (
          <div
            key={slot.key}
            className={
              errorMsg ? "upload-card upload-card-error" : "upload-card"
            }
          >
            <div className="upload-card-head">
              <div className="upload-card-title">
                <span className="upload-icon">{slot.icon}</span>
                <div>
                  <strong>
                    {slot.label}{" "}
                    {slot.required && <span className="req">*</span>}
                  </strong>
                  <small className="muted" style={{ display: "block" }}>
                    {slot.required ? "Required" : "Optional"} &middot; PDF / JPG
                    / PNG (max 5MB)
                  </small>
                </div>
              </div>
              {hasFile ? (
                <span className="badge ok">Uploaded</span>
              ) : slot.required ? (
                <span className="badge bad">Required</span>
              ) : (
                <span className="badge muted">Optional</span>
              )}
            </div>

            <small className="muted">{slot.hint}</small>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor={`f13-upload-${slot.key}`}>
                Select file (.pdf, .jpg, .png)
              </label>
              <input
                id={`f13-upload-${slot.key}`}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                disabled={isUploading}
                onChange={(e) => handleFileSelect(slot, e)}
              />
            </div>

            {isUploading && (
              <div>
                <small className="muted">Uploading... {progress}%</small>
                <div className="progress">
                  <div style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {hasFile && !isUploading && (
              <div className="row between">
                <small className="muted">
                  {docRecord.name}
                  {docRecord.size ? ` (${formatBytes(docRecord.size)})` : ""}
                </small>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={openingKey === slot.key}
                  onClick={() => handleOpen(slot.key, docRecord)}
                >
                  {openingKey === slot.key ? "Opening..." : "View / Download"}
                </button>
              </div>
            )}

            {errorMsg && <p className="err">{errorMsg}</p>}
          </div>
        );
      })}
    </div>
  );
}
