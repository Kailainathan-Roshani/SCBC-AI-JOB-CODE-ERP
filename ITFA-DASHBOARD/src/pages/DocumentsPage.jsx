import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { DOCUMENT_TYPES, DEFAULT_ASSESSMENT_YEARS } from '../utils/constants';
import { formatDateTime } from '../utils/formatters';
import { listAllDocuments } from '../services/firestoreService';
import { removeITFADocument } from '../services/storageService';
import DocumentPreviewModal from '../components/DocumentPreviewModal';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function DocumentsPage() {
  const { settings, workingAsStaff, showFlash, isFirebaseConfigured } = useITFA();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [yearFilter, setYear] = useState('ALL');
  const [typeFilter, setType] = useState('ALL');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const years = settings?.assessmentYears?.length ? settings.assessmentYears : DEFAULT_ASSESSMENT_YEARS;

  const loadDocs = async () => {
    setLoading(true);
    try {
      const all = await listAllDocuments();
      setDocs(all);
    } catch (err) {
      showFlash(err.message || 'Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isFirebaseConfigured) loadDocs(); else setLoading(false); }, [isFirebaseConfigured]); // eslint-disable-line

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (yearFilter !== 'ALL' && d.assessmentYear !== yearFilter) return false;
      if (typeFilter !== 'ALL' && d.documentType !== typeFilter) return false;
      if (q) {
        const hay = `${d.clientName||''} ${d.tinNumber||''} ${d.fileName||''} ${d.documentType||''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [docs, search, yearFilter, typeFilter]);

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await removeITFADocument({ existingDoc: removeTarget, staff: workingAsStaff });
      setDocs((prev) => prev.filter((d) => d.id !== removeTarget.id));
      showFlash('Document removed.', 'success');
      setRemoveTarget(null);
    } catch (err) {
      showFlash(err.message || 'Remove failed.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">RECORDS</div>
          <h1 className="mb-1">Documents</h1>
          <p className="mb-0">{filtered.length} of {docs.length} document(s) shown</p>
        </div>
        <button className="btn-itfa" onClick={loadDocs} disabled={loading}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      </div>

      <div className="glass mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <div className="field mb-0">
              <label>Search Taxpayer / TIN / File Name</label>
              <input type="text" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="col-md-3">
            <div className="field mb-0">
              <label>Assessment Year</label>
              <select value={yearFilter} onChange={(e) => setYear(e.target.value)}>
                <option value="ALL">All Years</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-3">
            <div className="field mb-0">
              <label>Document Type</label>
              <select value={typeFilter} onChange={(e) => setType(e.target.value)}>
                <option value="ALL">All Types</option>
                {DOCUMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="col-md-2">
            <button className="btn-itfa btn-sm-itfa" onClick={() => { setSearch(''); setYear('ALL'); setType('ALL'); }}>Clear</button>
          </div>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading documents…" /> :
        filtered.length === 0 ? (
          <EmptyState icon="bi-file-earmark-text" title="No documents found" description={docs.length === 0 ? 'No documents have been uploaded yet.' : 'No documents match the current filters.'} />
        ) : (
          <div className="glass">
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Document Type</th>
                    <th>Taxpayer</th>
                    <th>TIN</th>
                    <th>Year</th>
                    <th>File Name</th>
                    <th>Size</th>
                    <th>Upload Date</th>
                    <th>Uploaded By</th>
                    <th>Related Filing</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((doc) => (
                    <tr key={doc.id}>
                      <td><span className="badge-itfa cyan">{doc.documentType}</span></td>
                      <td>{doc.clientName || '—'}</td>
                      <td>{doc.tinNumber || '—'}</td>
                      <td>{doc.assessmentYear || '—'}</td>
                      <td className="small">{doc.fileName}</td>
                      <td className="small">{doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : '—'}</td>
                      <td className="small muted">{formatDateTime(doc.uploadedAt)}</td>
                      <td className="small muted">{doc.uploadedByStaffName || '—'}</td>
                      <td className="small">
                        {doc.filingId
                          ? <Link to={`/filings/${doc.filingId}`} className="text-info">{doc.filingId}</Link>
                          : '—'}
                      </td>
                      <td>
                        <div className="d-flex gap-1 flex-wrap">
                          <button className="btn-itfa btn-sm-itfa" onClick={() => setPreviewDoc(doc)} title="Preview"><i className="bi bi-eye" /></button>
                          {doc.downloadURL && (
                            <a href={doc.downloadURL} target="_blank" rel="noopener noreferrer" download={doc.fileName} className="btn-itfa btn-cyan btn-sm-itfa" title="Download">
                              <i className="bi bi-download" />
                            </a>
                          )}
                          <button className="btn-itfa btn-danger-itfa btn-sm-itfa" onClick={() => setRemoveTarget(doc)} title="Remove"><i className="bi bi-trash" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }

      <DocumentPreviewModal docItem={previewDoc} onClose={() => setPreviewDoc(null)} />
      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove Document"
        message={`Permanently remove "${removeTarget?.fileName}" (${removeTarget?.documentType})?`}
        confirmLabel="Remove"
        confirmVariant="danger"
        loading={removing}
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
