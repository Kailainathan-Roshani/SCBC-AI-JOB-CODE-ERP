import React, { useEffect, useState } from 'react';
import { Download, Eye, Paperclip, Trash2 } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { DOCUMENT_CATEGORIES, REQUIRED_DOCUMENT_CATEGORIES } from '../constants/formModules';
import { useForm06 } from '../context/Form06Context';
import { downloadDocumentFile } from '../firebase/storageService';
import { formatDateTime, formatFileSize } from '../utils/display';
import { validateDocumentFile, validateDocumentFileContent } from '../utils/validation';

export default function DocumentsModule() {
  const {
    bundle,
    saving,
    uploadProgress,
    uploadDocument,
    deleteDocument,
    goToStep,
    addFlash,
    registerSaveHandler,
  } = useForm06();
  const [category, setCategory] = useState('Board Resolution');
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [viewer, setViewer] = useState(null);

  useEffect(() => registerSaveHandler(() => {
    addFlash('Documents are stored as soon as they finish uploading.', 'info');
    return null;
  }), [addFlash, registerSaveHandler]);

  const uploadedCategories = new Set(bundle.documents.map((item) => item.category));

  const onUpload = async (event) => {
    event.preventDefault();
    const nextErrors = await validateDocumentFileContent(file, category);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const result = await uploadDocument(file, category);
    if (result?.ok) {
      setFile(null);
      setErrors({});
      event.target.reset();
    } else if (result?.errors) {
      setErrors(result.errors);
    }
  };

  const download = async (document) => {
    try {
      await downloadDocumentFile(document.downloadUrl, document.fileName);
    } catch (err) {
      addFlash(err.message || 'Download failed. Opening the file instead.', 'error');
      window.open(document.downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="grid">
      <form className="glass reveal" onSubmit={onUpload}>
        <fieldset className="plain" disabled={saving}>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <span className="card-icon" style={{ marginBottom: 0 }}><Paperclip size={20} /></span>
            <div>
              <h3 style={{ margin: 0 }}>Upload Required Documents</h3>
              <small>Files are stored in Firebase Storage. Metadata is stored in form06Documents.</small>
            </div>
          </div>
          <ul className="checklist">
            {REQUIRED_DOCUMENT_CATEGORIES.map((item) => (
              <li key={item}>
                <label>
                  <input type="checkbox" checked={uploadedCategories.has(item)} readOnly />
                  <span>{item} {uploadedCategories.has(item) ? 'uploaded' : 'required'}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="grid g2" style={{ marginTop: '1rem' }}>
            <Field id="docCategory" label="Document category *" error={errors.category}>
              <select id="docCategory" value={category} onChange={(event) => setCategory(event.target.value)}>
                {DOCUMENT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </Field>
            <Field id="docFile" label="File *" error={errors.file}>
              <input
                id="docFile"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={async (event) => {
                  const selected = event.target.files?.[0] || null;
                  setFile(selected);
                  if (selected) setErrors(await validateDocumentFileContent(selected, category));
                  else setErrors({ file: 'Choose a file to upload.' });
                }}
              />
            </Field>
          </div>
          {uploadProgress !== null && (
            <div>
              <div className="progress" aria-label="Upload progress"><div style={{ width: `${uploadProgress}%` }} /></div>
              <small>Uploading… {uploadProgress}%</small>
            </div>
          )}
          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? <span className="spinner" /> : null}
            Upload Document
          </button>
        </fieldset>
      </form>

      <div className="glass">
        <h3>Documents</h3>
        {bundle.documents.length === 0 ? <p>No documents uploaded.</p> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Category</th><th>File</th><th>Size</th><th>Uploaded</th><th></th></tr>
              </thead>
              <tbody>
                {bundle.documents.map((document) => (
                  <tr key={document.id}>
                    <td><span className="badge gold">{document.category}</span></td>
                    <td>{document.fileName}</td>
                    <td>{formatFileSize(document.fileSize)}</td>
                    <td>{formatDateTime(document.uploadedAtIso)}</td>
                    <td>
                      <div className="row">
                        <button type="button" className="btn btn-sm" onClick={() => setViewer(document)}><Eye size={14} /> View</button>
                        <button type="button" className="btn btn-sm" onClick={() => download(document)}><Download size={14} /> Download</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteDocument(document.id)}><Trash2 size={14} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ModuleFooter showSave={false} continueLabel="Continue" saving={saving} onPrev={() => goToStep(4)} onContinue={() => goToStep(6)} />
      </div>

      {viewer && (
        <div
          className="no-print"
          style={{ position: 'fixed', inset: 0, zIndex: 45, background: 'rgba(0,0,0,.6)', display: 'grid', placeItems: 'center', padding: '1rem' }}
          onClick={() => setViewer(null)}
        >
          <div className="glass" style={{ width: 'min(960px, 100%)' }} onClick={(event) => event.stopPropagation()}>
            <div className="row between">
              <h3 style={{ margin: 0 }}>{viewer.fileName}</h3>
              <button type="button" className="btn btn-sm" onClick={() => setViewer(null)}>Close</button>
            </div>
            {String(viewer.mimeType || '').startsWith('image/') ? (
              <img src={viewer.downloadUrl} alt={viewer.fileName} style={{ width: '100%', marginTop: '1rem', borderRadius: 12 }} />
            ) : (
              <iframe className="preview-frame" title={viewer.fileName} src={viewer.downloadUrl} style={{ marginTop: '1rem' }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
