import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BriefcaseBusiness,
  FileCheck2,
  CalendarClock,
  Users,
  FolderArchive,
  CheckSquare,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../firebase/firebase';
import { COLLECTIONS } from '../../firebase/firestore';
import { getCompanyById } from '../../services/companyService';
import { useRealtimeCollection } from '../../hooks/useRealtimeCollection';
import { useSystemSettings } from '../../context/SettingsContext';
import { formatDate } from '../../utils/formatters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';

export function CompanyDetailPage() {
  const { id } = useParams();
  const { settings } = useSystemSettings();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  const { data: appointedCompanies } = useRealtimeCollection(COLLECTIONS.APPOINTED_COMPANIES);
  const { data: resolutions } = useRealtimeCollection(COLLECTIONS.RESOLUTIONS);
  const { data: meetings } = useRealtimeCollection(COLLECTIONS.MEETINGS);
  const { data: directors } = useRealtimeCollection(COLLECTIONS.DIRECTORS);
  const { data: documents } = useRealtimeCollection(COLLECTIONS.DOCUMENTS);
  const { data: actionItems } = useRealtimeCollection(COLLECTIONS.ACTION_ITEMS);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    getCompanyById(id)
      .then((res) => {
        if (active) setCompany(res);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load company record.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const linked = useMemo(
    () => ({
      appointed: appointedCompanies.filter((a) => a.companyId === id),
      resolutions: resolutions.filter((r) => r.companyId === id),
      meetings: meetings.filter((m) => m.companyId === id),
      directors: directors.filter((d) => d.companyId === id),
      documents: documents.filter((d) => d.companyId === id),
      actions: actionItems.filter((a) => a.companyId === id),
    }),
    [appointedCompanies, resolutions, meetings, directors, documents, actionItems, id]
  );

  if (loading) {
    return (
      <div className="glass loading-state">
        <div className="spinner" />
        <p>Loading company profile...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/companies" className="btn btn-sm" style={{ marginBottom: '0.65rem' }}>
            <ArrowLeft size={14} /> Back to Companies
          </Link>
          <h1>{company ? company.companyName : 'Company Details'}</h1>
          {company && <p>Registration No: {company.registrationNumber}</p>}
        </div>
        {company && <StatusBadge status={company.companyStatus} />}
      </div>

      <FirebaseNotice error={error} />

      {!company ? (
        <div className="glass empty-state">
          <h3>Company record not found</h3>
          <p>Verify the company ID or configure Firebase in <code>.env</code>.</p>
        </div>
      ) : (
        <>
          <div className="glass" style={{ marginBottom: '1.25rem' }}>
            <div className="form-grid">
              <div><small>Contact Person</small><div>{company.contactPerson || '—'}</div></div>
              <div><small>Contact Phone</small><div>{company.contactPhone || '—'}</div></div>
              <div><small>Contact Email</small><div>{company.contactEmail || '—'}</div></div>
              <div><small>Registered Address</small><div>{company.registeredAddress || '—'}</div></div>
              <div className="full" style={{ marginTop: '0.75rem' }}>
                <small>Appointed Company Details</small>
                <div>{company.appointedCompanyDetails || '—'}</div>
              </div>
              <div className="full" style={{ marginTop: '0.75rem' }}>
                <small>Notes</small>
                <div>{company.notes || '—'}</div>
              </div>
            </div>
          </div>

          <div className="grid g2">
            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><BriefcaseBusiness size={16} className="gold-text" /> Appointed Records ({linked.appointed.length})</h3>
                <Link to="/appointed-companies">Manage</Link>
              </div>
              {linked.appointed.length === 0 ? <p className="muted">No appointed company records.</p> : (
                <div className="list-stack">
                  {linked.appointed.map((a) => (
                    <div key={a.id} className="list-item">
                      <div>
                        <strong>{a.appointmentRef}</strong>
                        <span>Officer: {a.responsibleOfficer || '—'} • Expiry: {formatDate(a.expiryDate, settings.dateFormat)}</span>
                      </div>
                      <StatusBadge status={a.appointmentStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><FileCheck2 size={16} className="emerald-text" /> Resolutions ({linked.resolutions.length})</h3>
                <Link to="/resolutions">Manage</Link>
              </div>
              {linked.resolutions.length === 0 ? <p className="muted">No resolutions linked.</p> : (
                <div className="list-stack">
                  {linked.resolutions.map((r) => (
                    <div key={r.id} className="list-item">
                      <div>
                        <strong>{r.referenceNumber} – {r.title}</strong>
                        <span>{r.resolutionType} • {formatDate(r.resolutionDate, settings.dateFormat)}</span>
                      </div>
                      <StatusBadge status={r.approvalStatus} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><CalendarClock size={16} className="cyan-text" /> Meetings ({linked.meetings.length})</h3>
                <Link to="/meetings">Manage</Link>
              </div>
              {linked.meetings.length === 0 ? <p className="muted">No meetings linked.</p> : (
                <div className="list-stack">
                  {linked.meetings.map((m) => (
                    <div key={m.id} className="list-item">
                      <div>
                        <strong>{m.title}</strong>
                        <span>{m.meetingType} • {formatDate(m.meetingDate, settings.dateFormat)}</span>
                      </div>
                      <StatusBadge status={m.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><Users size={16} className="gold-text" /> Directors ({linked.directors.length})</h3>
                <Link to="/directors">Manage</Link>
              </div>
              {linked.directors.length === 0 ? <p className="muted">No directors linked.</p> : (
                <div className="list-stack">
                  {linked.directors.map((d) => (
                    <div key={d.id} className="list-item">
                      <div>
                        <strong>{d.name}</strong>
                        <span>{d.designation} • {d.email || d.contactInfo || '—'}</span>
                      </div>
                      <StatusBadge status={d.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><FolderArchive size={16} className="emerald-text" /> Documents ({linked.documents.length})</h3>
                <Link to="/documents">Manage</Link>
              </div>
              {linked.documents.length === 0 ? <p className="muted">No documents linked.</p> : (
                <div className="list-stack">
                  {linked.documents.map((doc) => (
                    <div key={doc.id} className="list-item">
                      <div>
                        <strong>{doc.title}</strong>
                        <span>{doc.category} • {doc.fileName}</span>
                      </div>
                      <span className="badge cyan">{doc.fileType || 'FILE'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass">
              <div className="row between" style={{ marginBottom: '0.85rem' }}>
                <h3 style={{ margin: 0 }}><CheckSquare size={16} className="cyan-text" /> Action Items ({linked.actions.length})</h3>
                <Link to="/action-items">Manage</Link>
              </div>
              {linked.actions.length === 0 ? <p className="muted">No action items linked.</p> : (
                <div className="list-stack">
                  {linked.actions.map((a) => (
                    <div key={a.id} className="list-item">
                      <div>
                        <strong>{a.description}</strong>
                        <span>{a.assignedPerson || 'Unassigned'} • Due {formatDate(a.dueDate, settings.dateFormat)}</span>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
