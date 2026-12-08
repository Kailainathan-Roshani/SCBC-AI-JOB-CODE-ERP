import React from 'react';
import { Link } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { formatDateTime } from '../utils/formatters';
import EmptyState from '../components/EmptyState';

export default function ProfilePage() {
  const {
    workingAsStaff, workingAsStaffId, setWorkingAsStaffId,
    activeStaffList, filings, notifications,
  } = useITFA();

  const myFilings = workingAsStaff
    ? filings.filter((f) => f.assignedStaffId === workingAsStaff.id || f.updatedByStaffId === workingAsStaff.id)
    : [];

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div>
      <div className="eyebrow mb-1">WORKING AS</div>
      <h1 className="mb-3">My Profile</h1>

      {!workingAsStaff ? (
        <div>
          <div className="notice notice-bad mb-4">
            <strong><i className="bi bi-person-x me-2" />No Staff Identity Selected</strong>
            <div className="small mt-1">
              Select a staff identity from the sidebar selector to track filing activity and audit logs under your name.
              This is <strong>not authentication</strong> — it is a manual attribution selector for internal use only.
            </div>
          </div>

          <div className="glass" style={{ maxWidth: 480 }}>
            <h3 className="mb-3">Select Staff Identity</h3>
            {activeStaffList.length === 0 ? (
              <EmptyState
                icon="bi-person-badge"
                title="No active staff"
                description="No active staff records found. Add staff members first."
                action={<Link to="/staff" className="btn-itfa btn-gold"><i className="bi bi-person-plus" /> Add Staff</Link>}
              />
            ) : (
              <>
                <div className="field">
                  <label htmlFor="profileStaffSelect">Working As (Staff Identity)</label>
                  <select id="profileStaffSelect" value={workingAsStaffId} onChange={(e) => setWorkingAsStaffId(e.target.value)}>
                    <option value="">— Select Staff Identity —</option>
                    {activeStaffList.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName} ({s.staffCode || s.designation || 'Staff'})</option>
                    ))}
                  </select>
                </div>
                <p className="small muted mt-2">
                  <i className="bi bi-info-circle me-1" />
                  Your selection is remembered in this browser. This selector is for filing attribution and audit logs only — it is not secure authentication.
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="grid g2 mb-4">
            <div className="glass">
              <h3 className="text-warning mb-3"><i className="bi bi-person-circle me-2" />Staff Identity</h3>
              <div className="row g-2 small">
                {[
                  ['Full Name', workingAsStaff.fullName],
                  ['Staff Code', workingAsStaff.staffCode || '—'],
                  ['Email', workingAsStaff.email || '—'],
                  ['Designation', workingAsStaff.designation || '—'],
                  ['Department', workingAsStaff.department || '—'],
                  ['Status', workingAsStaff.status || 'Active'],
                ].map(([label, val]) => (
                  <React.Fragment key={label}>
                    <div className="col-5 muted">{label}:</div>
                    <div className="col-7 fw-semibold">{val}</div>
                  </React.Fragment>
                ))}
              </div>
              <div className="mt-3">
                <button className="btn-itfa btn-sm-itfa btn-danger-itfa" onClick={() => setWorkingAsStaffId('')}>
                  <i className="bi bi-box-arrow-right" /> Clear Identity
                </button>
              </div>
            </div>

            <div className="glass">
              <h3 className="text-info mb-3">Activity Summary</h3>
              <div className="grid g2 mb-3">
                <div className="glass" style={{ padding: '1rem' }}>
                  <div className="small muted">Filings Handled</div>
                  <div className="stat mt-1">{myFilings.length}</div>
                </div>
                <div className="glass" style={{ padding: '1rem' }}>
                  <div className="small muted">Unread Notifications</div>
                  <div className="stat mt-1" style={{ color: unread > 0 ? 'var(--gold)' : 'var(--emerald)' }}>{unread}</div>
                </div>
              </div>
              <div className="notice notice-cyan small">
                <strong><i className="bi bi-shield-exclamation me-1" />Security Notice</strong>
                <p className="mb-0 mt-1">
                  This "Working As" selector is <strong>not authentication</strong>. It records which staff member performed actions in audit logs. It does not verify identity or restrict access. For production use, secure Firebase Authentication with role-based access is required.
                </p>
              </div>
            </div>
          </div>

          {/* Change working as */}
          <div className="glass mb-4" style={{ maxWidth: 480 }}>
            <h3 className="mb-3">Switch Staff Identity</h3>
            <div className="field">
              <label htmlFor="switchStaffSelect">Working As</label>
              <select id="switchStaffSelect" value={workingAsStaffId} onChange={(e) => setWorkingAsStaffId(e.target.value)}>
                <option value="">— None —</option>
                {activeStaffList.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName} ({s.staffCode || s.designation || 'Staff'})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Recent filings */}
          {myFilings.length > 0 && (
            <div className="glass">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="mb-0">My Recent Filings</h3>
                <Link to="/filings" className="small">View All →</Link>
              </div>
              <div className="table-wrap">
                <table className="itfa-table">
                  <thead>
                    <tr><th>Taxpayer</th><th>Year</th><th>Status</th><th>Updated</th></tr>
                  </thead>
                  <tbody>
                    {myFilings.slice(0, 8).map((f) => (
                      <tr key={f.id}>
                        <td><Link to={`/filings/${f.id}`} className="fw-semibold">{f.clientName}</Link></td>
                        <td><span className="badge-itfa gold">{f.assessmentYear}</span></td>
                        <td><span className="badge-itfa cyan">{f.filingStatus}</span></td>
                        <td className="small muted">{formatDateTime(f.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
