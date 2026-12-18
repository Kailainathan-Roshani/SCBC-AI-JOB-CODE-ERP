import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateTime, formatFileSize } from '../../utils/formatters';
import {
  deleteDocument,
  DOCUMENT_TYPES,
  downloadDocument,
} from '../../services/documentService';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function DocumentsPage() {
  const { documents, companies, filings, addFlash } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [docType, setDocType] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (q) {
        const hit =
          (d.fileName || '').toLowerCase().includes(q) ||
          (d.companyName || '').toLowerCase().includes(q) ||
          (d.tinNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (docType && d.documentType !== docType) return false;
      if (companyFilter && d.companyName !== companyFilter) return false;
      if (dateFilter && !(d.uploadDate || '').startsWith(dateFilter)) return false;
      return true;
    });
  }, [documents, search, docType, companyFilter, dateFilter]);

  const companyOptions = useMemo(() => {
    const set = new Set([
      ...companies.map((c) => c.companyName),
      ...documents.map((d) => d.companyName),
    ]);
    return Array.from(set).filter(Boolean).sort();
  }, [companies, documents]);

  function getRelatedFilingLabel(filingId) {
    if (!filingId) return 'Unlinked';
    const found = filings.find((f) => f.id === filingId);
    if (!found) return filingId;
    return `${found.quarter} ${found.assessmentYear}`;
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocument(deleteTarget);
      addFlash(`Deleted document "${deleteTarget.fileName}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      addFlash(err?.message || 'Failed to delete document.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Supporting Evidence Repository</span>
          <h1>Documents ({documents.length})</h1>
          <p style={{ marginBottom: 0 }}>
            Preview, download, and manage uploaded SSCL sales summaries, VAT returns, bank statements, and payment receipts.
          </p>
        </div>
      </div>

      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1.1rem' }}>
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search File / Company / TIN</label>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
              />
              <input
                type="text"
                style={{ paddingLeft: '2.1rem' }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
              />
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Document Type</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="">All Document Types</option>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company</label>
            <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
              <option value="">All Companies</option>
              {companyOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label>Upload Date</label>
            <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </div>

          <div>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => {
                setSearch('');
                setDocType('');
                setCompanyFilter('');
                setDateFilter('');
              }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        </div>
      </div>

      <div className="glass">
        {filteredDocs.length === 0 ? (
          <div className="empty-state">
            <FolderOpen size={34} style={{ color: 'var(--gold)', marginBottom: '.5rem' }} />
            <h3>No Documents Found</h3>
            <p>Upload supporting PDF/JPG/PNG files inside any STF filing form to see them here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Document Type</th>
                  <th>Company</th>
                  <th>TIN</th>
                  <th>File Name</th>
                  <th>File Size</th>
                  <th>Upload Date</th>
                  <th>Uploaded By</th>
                  <th>Related Filing</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <span className="badge gold">{d.documentType}</span>
                    </td>
                    <td>{d.companyName || '—'}</td>
                    <td className="mono">{d.tinNumber || '—'}</td>
                    <td>
                      <div className="mono">{d.fileName}</div>
                      <small>
                        {d.storageProvider === 'firebase-storage'
                          ? 'Firebase Storage'
                          : 'Local IndexedDB'}
                      </small>
                    </td>
                    <td>{formatFileSize(d.fileSize)}</td>
                    <td>{formatDateTime(d.uploadDate)}</td>
                    <td>{d.uploadedBy}</td>
                    <td>
                      {d.relatedFilingId ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => navigate(`/filings/edit/${d.relatedFilingId}`)}
                        >
                          <ExternalLink size={12} /> {getRelatedFilingLabel(d.relatedFilingId)}
                        </button>
                      ) : (
                        <span className="muted">Unlinked</span>
                      )}
                    </td>
                    <td>
                      <div className="td-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setPreviewDoc(d)}
                        >
                          <Eye size={13} /> View
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={async () => {
                            try {
                              await downloadDocument(d);
                            } catch (err) {
                              addFlash(err?.message || 'Download failed.', 'error');
                            }
                          }}
                        >
                          <Download size={13} /> Download
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => setDeleteTarget(d)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DocumentPreviewModal docRecord={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.fileName}" (${deleteTarget.documentType})?`
            : ''
        }
        confirmLabel="Delete Document"
        danger
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
