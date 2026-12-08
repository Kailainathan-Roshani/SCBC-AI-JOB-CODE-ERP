import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DocumentPreviewModal, { downloadStoredFile } from '../components/DocumentPreviewModal.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { DOC_CATEGORIES, F20_BASE } from '../constants/f20Constants.js';
import useF20Applications from '../hooks/useF20Applications.js';
import useF20User from '../hooks/useF20User.js';
import { formatBytes, formatDate } from '../utils/format.js';
import { canEditForm } from '../utils/workflow.js';

export default function F20Documents() {
  const user = useF20User();
  const { apps, loading, error } = useF20Applications(user);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [previewFile, setPreviewFile] = useState(null);

  const flatRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [];
    for (const app of apps) {
      for (const cat of DOC_CATEGORIES) {
        if (catFilter && cat.key !== catFilter) continue;
        const files = app.documents?.[cat.key] || [];
        for (const f of files) {
          if (q && ![app.refNo, app.client?.fullName, f.name, cat.label].some((v) => String(v || '').toLowerCase().includes(q))) {
            continue;
          }
          list.push({ app, cat, file: f });
        }
      }
    }
    return list;
  }, [apps, catFilter, search]);

  const missingPrimaryCount = useMemo(
    () => apps.filter((a) => !(a.documents?.supportingFiles || []).length).length,
    [apps],
  );

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h4 className="mb-0">Document Management</h4>
          <small className="text-muted">View, preview, and download supporting documents across F20 records</small>
        </div>
        <Link to={F20_BASE} className="btn btn-outline-secondary btn-sm">Back to Dashboard</Link>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4"><div className="card border-primary h-100"><div className="card-body"><div className="text-muted small">Visible Applications</div><div className="display-6 text-primary">{apps.length}</div></div></div></div>
        <div className="col-md-4"><div className="card border-success h-100"><div className="card-body"><div className="text-muted small">Stored Files (Filtered)</div><div className="display-6 text-success">{flatRows.length}</div></div></div></div>
        <div className="col-md-4"><div className="card border-warning h-100"><div className="card-body"><div className="text-muted small">Missing Primary Supporting Doc</div><div className="display-6 text-warning">{missingPrimaryCount}</div></div></div></div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <input
                className="form-control"
                placeholder="Search by Ref ID, client, or file name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search documents"
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="">All categories</option>
                {DOC_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div className="col-md-2 d-grid">
              <button type="button" className="btn btn-outline-secondary" onClick={() => { setSearch(''); setCatFilter(''); }}>
                Clear
              </button>
            </div>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {loading ? (
            <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Category</th>
                    <th>Application</th>
                    <th>Client</th>
                    <th>Status</th>
                    <th>Size</th>
                    <th>Uploaded</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {flatRows.map(({ app, cat, file }) => (
                    <tr key={`${app.id}-${file.path}`}>
                      <td>
                        <button type="button" className="btn btn-link p-0 text-start" onClick={() => setPreviewFile(file)}>
                          {file.name}
                        </button>
                      </td>
                      <td className="small">{cat.label}</td>
                      <td><Link to={`${F20_BASE}/${app.id}`}>{app.refNo}</Link></td>
                      <td>{app.client?.fullName || '-'}</td>
                      <td><StatusBadge status={app.status} /></td>
                      <td className="small">{formatBytes(file.size)}</td>
                      <td className="small">{formatDate(file.uploadedAt)}</td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => setPreviewFile(file)}>Preview</button>
                        <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => downloadStoredFile(file)}>Download</button>
                        {canEditForm(app, user) && (
                          <Link to={`${F20_BASE}/${app.id}/edit`} className="btn btn-sm btn-outline-warning">Manage</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!flatRows.length && (
                    <tr><td colSpan={8} className="text-center text-muted py-4">No matching documents found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <DocumentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
