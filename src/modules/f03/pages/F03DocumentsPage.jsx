import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, X } from 'lucide-react';
import { listApplicationDocuments } from '../services/f03DocumentService.js';
import { listApplications } from '../services/f03Service.js';
import { F03_DOCUMENT_CATEGORIES } from '../utils/f03Constants.js';
import { formatDateTime, formatFileSize } from '../utils/formatters.js';

export default function F03DocumentsPage() {
  const [apps, setApps] = useState([]);
  const [docs, setDocs] = useState([]);
  const [appFilter, setAppFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [aRows, dRows] = await Promise.all([
          listApplications({ includeDeleted: false }),
          listApplicationDocuments(),
        ]);
        if (!cancelled) {
          setApps(aRows);
          setDocs(dRows);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const appMap = new Map(apps.map((a) => [a.id, a]));
  const filtered = docs.filter((d) => {
    if (appFilter && d.applicationId !== appFilter) return false;
    if (catFilter && d.category !== catFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>F03 Document Repository</h2>
          <p>Authorized staff access to all Form 03 supporting certificates and receipts</p>
        </div>
      </div>

      <div className="f03-card">
        <div className="f03-form-grid" style={{ marginBottom: 14 }}>
          <div className="f03-field">
            <label>Filter by Application</label>
            <select value={appFilter} onChange={(e) => setAppFilter(e.target.value)}>
              <option value="">All Applications</option>
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.applicationId || a.id} — {a.companyDetails?.companyName}
                </option>
              ))}
            </select>
          </div>

          <div className="f03-field">
            <label>Document Category</label>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">All Categories</option>
              {F03_DOCUMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="f03-table-wrap">
          <table className="f03-table">
            <thead>
              <tr>
                <th>Application</th>
                <th>Category</th>
                <th>Document Name</th>
                <th>Size</th>
                <th>Uploaded By</th>
                <th>Upload Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 18 }}>Loading documents...</td></tr>
              )}
              {!loading && filtered.map((d) => {
                const app = appMap.get(d.applicationId);
                return (
                  <tr key={d.id}>
                    <td>
                      {app ? (
                        <Link to={`/f03/applications/${app.id}`} style={{ color: '#22D3EE', fontWeight: 600 }}>
                          {app.applicationId} ({app.companyDetails?.companyName})
                        </Link>
                      ) : d.applicationId}
                    </td>
                    <td><span className="f03-badge f03-badge-prior">{d.category}</span></td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <FileText size={14} color="#94A3B8" />
                        {d.name}
                      </span>
                    </td>
                    <td>{formatFileSize(d.size)}</td>
                    <td>{d.uploadedByName || 'Staff'}</td>
                    <td>{formatDateTime(d.uploadedAt)}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="f03-btn"
                        style={{ padding: '4px 8px', marginRight: 6 }}
                        onClick={() => setPreviewDoc(d)}
                      >
                        <Eye size={13} /> Preview
                      </button>
                      <a
                        className="f03-btn f03-btn-gold"
                        style={{ padding: '4px 8px' }}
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
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94A3B8', padding: 18 }}>No documents found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewDoc && (
        <div className="f03-modal-backdrop" role="dialog" aria-modal="true">
          <div className="f03-modal" style={{ width: 'min(880px, 96%)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong>{previewDoc.name}</strong>
              <button type="button" className="f03-btn" style={{ padding: '4px 8px' }} onClick={() => setPreviewDoc(null)}>
                <X size={15} /> Close
              </button>
            </div>
            {previewDoc.type?.startsWith('image/') ? (
              <img src={previewDoc.url} alt={previewDoc.name} style={{ maxWidth: '100%', maxHeight: '72vh', display: 'block', margin: '0 auto', borderRadius: 8 }} />
            ) : (
              <iframe title={previewDoc.name} src={previewDoc.url} style={{ width: '100%', height: '72vh', border: 0, borderRadius: 8, background: '#fff' }} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
