import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, FileText, Image as ImageIcon, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { ALLOWED_FILES, DOC_CATEGORIES, runtime, requiredDocsFor } from '../utils/constants';
import { fmtSize } from '../utils/format';
import { validateFile } from '../utils/validators';
import { getFile } from '../services/documentStore';

function PreviewModal({ item, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const isImage = item.type.startsWith('image/');
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="glass modal modal-wide" role="dialog" aria-modal="true" aria-label={`Preview of ${item.name}`}>
        <div className="row between">
          <h2 className="truncate">{item.name}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose} autoFocus><X size={14} aria-hidden="true" /> Close</button>
        </div>
        {isImage ? <img className="preview-img" src={item.url} alt={item.name} /> : <iframe className="preview-frame" src={item.url} title={item.name} />}
      </div>
    </div>
  );
}

/**
 * docs = [{ id, category, fileName, size, type, file?, removed? }]
 * `file` exists only for files attached in this session (not yet saved).
 */
export default function DocumentsSection({ appId, docs, setDocs, status, errors }) {
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const replaceTarget = useRef(null);
  const replaceInput = useRef(null);
  const required = new Set(requiredDocsFor(status));
  const accept = Object.keys(ALLOWED_FILES).map((e) => `.${e}`).join(',');

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const makeEntry = (category, file) => ({
    id: crypto.randomUUID(), category, fileName: file.name, size: file.size, type: file.type, file, uploadedAt: new Date().toISOString(),
  });

  async function accepted(files) {
    const ok = [];
    for (const f of files) {
      const problem = await validateFile(f);
      if (problem) toast.error(problem, { duration: 6000 }); else ok.push(f);
    }
    return ok;
  }

  async function add(category, fileList) {
    setBusy(true);
    const ok = await accepted(Array.from(fileList));
    setBusy(false);
    if (ok.length) setDocs((d) => [...d, ...ok.map((f) => makeEntry(category, f))]);
  }

  async function replace(fileList) {
    const target = replaceTarget.current;
    if (!target || !fileList.length) return;
    setBusy(true);
    const [file] = await accepted([fileList[0]]);
    setBusy(false);
    if (!file) return;
    setDocs((all) => {
      const next = all.map((d) => {
        if (d.id !== target.id) return d;
        // unsaved file: just swap it; saved file: mark the old one removed and add a new entry
        return d.file ? makeEntry(d.category, file) : { ...d, removed: true };
      });
      return target.file ? next : [...next, makeEntry(target.category, file)];
    });
  }

  const remove = (doc) => setDocs((all) => (doc.file ? all.filter((d) => d.id !== doc.id) : all.map((d) => (d.id === doc.id ? { ...d, removed: true } : d))));
  const undo = (doc) => setDocs((all) => all.map((d) => (d.id === doc.id ? { ...d, removed: false } : d)));

  async function openPreview(doc) {
    try {
      const blob = doc.file || (await getFile(appId, doc.id));
      if (!(blob instanceof Blob)) {
        toast.error('This file is not stored on this computer. Documents are kept in the browser they were attached from.');
        return;
      }
      setPreview({ name: doc.fileName, type: doc.type, url: URL.createObjectURL(new Blob([blob], { type: doc.type })) });
    } catch (err) {
      toast.error(`Could not open the file: ${err.message}`);
    }
  }

  return (
    <div>
      <div className="notice">
        Accepted: PDF, JPG, JPEG, PNG · up to {runtime.maxFileMb} MB each. Because this app has no login, files are stored only in this browser on this computer
        (never in public cloud storage). Only the file name, size and category are saved to the database.
      </div>
      <input ref={replaceInput} type="file" accept={accept} hidden onChange={(e) => { replace(Array.from(e.target.files)); e.target.value = ''; }} />
      <div className="doc-grid">
        {DOC_CATEGORIES.map(({ key, label }) => {
          const items = docs.filter((d) => d.category === key);
          const live = items.filter((d) => !d.removed);
          const isReq = required.has(key);
          const err = errors[`documents.${key}`];
          const inputId = `doc-${key}`;
          return (
            <div key={key} className={`doc-card ${err ? 'has-error' : ''}`}>
              <div className="row between">
                <strong>{label}</strong>
                {isReq ? <span className={`badge ${live.length ? 'ok' : 'warn'}`}>{live.length ? 'Required · attached' : 'Required'}</span> : <span className="badge muted">Optional</span>}
              </div>
              {items.length === 0 && <p className="muted doc-empty">No file attached.</p>}
              <ul className="doc-list">
                {items.map((d) => (
                  <li key={d.id} className={d.removed ? 'doc-removed' : ''}>
                    {d.type.startsWith('image/') ? <ImageIcon size={16} aria-hidden="true" /> : <FileText size={16} aria-hidden="true" />}
                    <span className="doc-name" title={d.fileName}>{d.fileName}</span>
                    <small>{fmtSize(d.size)}</small>
                    <span className={`badge ${d.removed ? 'bad' : d.file ? 'warn' : 'ok'}`}>
                      {d.removed ? 'Will be removed' : d.file ? 'Ready – saves with filing' : 'Saved'}
                    </span>
                    <span className="row doc-actions">
                      {d.removed ? (
                        <button type="button" className="btn btn-sm" onClick={() => undo(d)}>Undo</button>
                      ) : (
                        <>
                          <button type="button" className="btn btn-sm" onClick={() => openPreview(d)} aria-label={`Preview ${d.fileName}`}><Eye size={13} aria-hidden="true" /> Preview</button>
                          <button type="button" className="btn btn-sm" onClick={() => { replaceTarget.current = d; replaceInput.current?.click(); }} aria-label={`Replace ${d.fileName}`}><RefreshCw size={13} aria-hidden="true" /> Replace</button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(d)} aria-label={`Remove ${d.fileName}`}><Trash2 size={13} aria-hidden="true" /> Remove</button>
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-sm upload-btn" disabled={busy} onClick={() => document.getElementById(inputId)?.click()} aria-label={`Upload file for ${label}`}>
                <Upload size={14} aria-hidden="true" /> {busy ? 'Checking…' : 'Upload file'}
              </button>
              <input
                id={inputId} type="file" accept={accept} multiple hidden
                onChange={(e) => { add(key, e.target.files); e.target.value = ''; }}
              />
              {err && <p className="err" role="alert">{err}</p>}
            </div>
          );
        })}
      </div>
      {preview && <PreviewModal item={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
