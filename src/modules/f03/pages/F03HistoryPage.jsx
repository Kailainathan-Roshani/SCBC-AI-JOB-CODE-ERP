import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import F03History from '../components/F03History.jsx';
import { listAllHistory, listApplicationHistory } from '../services/f03HistoryService.js';
import { listApplications } from '../services/f03Service.js';

export default function F03HistoryPage() {
  const location = useLocation();
  const initialAppId = new URLSearchParams(location.search).get('appId') || '';

  const [apps, setApps] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(initialAppId);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listApplications({ includeDeleted: true }).then(setApps).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const rows = selectedAppId
          ? await listApplicationHistory(selectedAppId)
          : await listAllHistory(150);
        if (!cancelled) setHistory(rows);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedAppId]);

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>F03 Application Audit &amp; History</h2>
          <p>Immutable chronological record of creations, edits, status transitions, documents, and remarks</p>
        </div>
      </div>

      <div className="f03-card">
        <div className="f03-field" style={{ maxWidth: 420 }}>
          <label>Filter by Application</label>
          <select value={selectedAppId} onChange={(e) => setSelectedAppId(e.target.value)}>
            <option value="">All F03 Applications (Latest 150 Events)</option>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.applicationId || a.id} — {a.companyDetails?.companyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="f03-card">Loading history...</div>
      ) : (
        <F03History
          history={history}
          title={selectedAppId ? 'Selected Application History' : 'Recent F03 Activity History'}
        />
      )}
    </div>
  );
}
