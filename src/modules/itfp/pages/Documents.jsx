import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, X } from 'lucide-react';
import { DOCUMENT_CATEGORIES } from '../constants/itfpConstants.js';
import { listDocuments, listFilings } from '../services/firestoreService.js';
import { formatDateTime, formatFileSize } from '../utils/formatters.js';

export default function Documents() {
  const [filings, setFilings] = useState([]);
  const [docs, setDocs] = useState([]);
  const [selectedFiling, setSelectedFiling] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [fRows, dRows] = await Promise.all([listFilings(), listDocuments()]);
        if (!cancelled) {
          setFilings(fRows);
          setDocs(dRows);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filingMap = new Map(filings.map((f) => [f.id, f]));

  const filtered = docs.filter((d) => {
    if (selectedFiling && d.filingId !== selectedFiling) return false;
    if (categoryFilter && d.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Document Repository</h2>
          <p>Browse, preview, and download T10 certificates, salary slips, and EPF statements</p>
        </div>
      </div>

      <div className="itfp-card">
        <div className="itfp-form-grid" style={{ marginBottom: 14 }}>
          <div className="itfp-field">
            <label>Filter by Filing / Taxpayer</label>
            <select value={selectedFiling} onChange={(e) => setSelectedFiling(e.target.value)}>
              <option value="">All Filings</option>
              {filings.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fullName} ({f.tin}) — AY {f.assessmentYear}
                </option>
              ))}
            </select>
          </div>

          <div className="itfp-field">
            <label>Document Category</label>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="itfp-table-wrap">
          <table className="itfp-table">
            <thead>
              <tr>
                <th>Taxpayer / AY</th>
                <th>Category</th>
                <th>File Name</th>
                <th>Employer</th>
                <th>Size</th>
                <th>Uploaded</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 18 }}>Loading documents...</td></tr>
              )}
              {!loading && filtered.map((d) => {
                const filing = filingMap.get(d.filingId);
                return (
                  <tr key={d.id}>
                    <td>
                      {filing ? (
                        <Link to={`/itfp/filings/${filing.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                          {filing.fullName} ({filing.assessmentYear})
                        </Link>
                      ) : d.filingId}
                    </td>
                    <td><span className="itfp-badge itfp-badge-progress">{d.category}</span></td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <FileText size={14} color="#94A3B8" />
                        {d.name}
                      </span>
                    </td>
                    <td>{d.employerLabel || '—'}</td>
                    <td>{formatFileSize(d.size)}</td>
                    <td>{formatDateTime(d.uploadedAt)}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="itfp-btn"
                        style={{ padding: '4px 9px', marginRight: 6 }}
                        onClick={() => setPreviewDoc(d)}
                      >
                        <Eye size={13} /> Preview
                      </button>
                      <a
                        className="itfp-btn itfp-btn-gold"
                        style={{ padding: '4px 9px' }}
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        download={d.name}
                      >
                        <Download size={13} /> Download
                      </a>
                    </td>
                  </tr>
                );
              })}
              {!loading && !filtered.length && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 18 }}>
                    No documents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewDoc && (
        <div className="itfp-modal-backdrop" role="dialog" aria-modal="true">
          <div className="itfp-modal" style={{ width: 'min(860px, 96%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>{previewDoc.name}</strong>
              <button type="button" className="itfp-btn" style={{ padding: '4px 8px' }} onClick={() => setPreviewDoc(null)}>
                <X size={15} /> Close
              </button>
            </div>
            {previewDoc.type?.startsWith('image/') ? (
              <img src={previewDoc.url} alt={previewDoc.name} style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block', margin: '0 auto', borderRadius: 8 }} />
            ) : (
              <iframe title={previewDoc.name} src={previewDoc.url} style={{ width: '100%', height: '70vh', border: 0, borderRadius: 8, background: '#fff' }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
