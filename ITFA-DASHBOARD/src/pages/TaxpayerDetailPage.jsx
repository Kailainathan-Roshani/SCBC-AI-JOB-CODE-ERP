import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getClientById,
  listDocumentsByClient,
  listFilingsByClient,
  listStatusHistoryByClient,
  listAuditLogs,
} from '../services/firestoreService';
import { formatDateTime, formatLKR } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import DocumentPreviewModal from '../components/DocumentPreviewModal';

export default function TaxpayerDetailPage() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [filings, setFilings] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [c, f, d, h, logs] = await Promise.all([
          getClientById(clientId),
          listFilingsByClient(clientId),
          listDocumentsByClient(clientId),
          listStatusHistoryByClient(clientId),
          listAuditLogs(),
        ]);
        if (!active) return;
        setClient(c);
        setFilings(f);
        setDocuments(d);
        setHistory(h);
        const filingIds = new Set(f.map((item) => item.id));
        setAuditLogs(
          logs.filter((l) => l.relatedId === clientId || filingIds.has(l.relatedId))
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [clientId]);

  if (loading) return <LoadingSpinner text="Loading taxpayer profile..." />;

  if (!client) {
    return (
      <div className="glass text-center py-5">
        <h3>Taxpayer Not Found</h3>
        <p className="muted">No taxpayer exists with ID {clientId}.</p>
        <Link to="/taxpayers" className="btn-itfa btn-gold">
          Back to All Taxpayers
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">TAXPAYER PROFILE • {client.clientCode || client.id}</div>
          <h1 className="mb-1">{client.fullName}</h1>
          <p className="mb-0">
            TIN: <strong>{client.tinNumber}</strong> • NIC: <strong>{client.nicNumber}</strong>
            {client.vtinNumber ? ` • VTIN: ${client.vtinNumber}` : ''}
          </p>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="btn-itfa"
            onClick={() => navigate(`/taxpayers/${client.id}/edit`)}
          >
            <i className="bi bi-pencil" /> Edit Taxpayer
          </button>
          <button
            type="button"
            className="btn-itfa btn-cyan"
            onClick={() => navigate(`/filing-history/${client.id}`)}
          >
            <i className="bi bi-clock-history" /> Full Filing History
          </button>
          <button
            type="button"
            className="btn-itfa btn-gold"
            onClick={() => navigate(`/filings/new?clientId=${client.id}`)}
          >
            <i className="bi bi-file-earmark-plus" /> New ITFA Filing
          </button>
        </div>
      </div>

      {/* Personal Details */}
      <div className="grid g2 mb-4">
        <div className="glass">
          <h3 className="text-warning mb-3">Personal &amp; Contact Details</h3>
          <div className="row g-2 small">
            <div className="col-6 muted">Date of Birth:</div>
            <div className="col-6">{client.dateOfBirth || '—'}</div>
            <div className="col-6 muted">Gender:</div>
            <div className="col-6">{client.gender || '—'}</div>
            <div className="col-6 muted">Marital Status:</div>
            <div className="col-6">{client.maritalStatus || '—'}</div>
            {client.maritalStatus === 'Married' && (
              <>
                <div className="col-6 muted">Spouse Name:</div>
                <div className="col-6">{client.spouseName || '—'}</div>
              </>
            )}
            <div className="col-6 muted">Phone Number:</div>
            <div className="col-6">{client.phoneNumber || '—'}</div>
            <div className="col-6 muted">Email Address:</div>
            <div className="col-6">{client.emailAddress || '—'}</div>
            <div className="col-6 muted">Address:</div>
            <div className="col-6">{client.residentialAddress || '—'}</div>
          </div>
        </div>

        <div className="glass">
          <h3 className="text-info mb-3">Bank Account (For Refund Claims)</h3>
          <div className="row g-2 small">
            <div className="col-6 muted">Bank Name:</div>
            <div className="col-6">{client.bankName || '—'}</div>
            <div className="col-6 muted">Branch:</div>
            <div className="col-6">{client.bankBranch || '—'}</div>
            <div className="col-6 muted">Account Number:</div>
            <div className="col-6">{client.bankAccountNumber || '—'}</div>
            <div className="col-6 muted">Account Holder:</div>
            <div className="col-6">{client.bankAccountHolder || '—'}</div>
            <div className="col-6 muted">Registered On:</div>
            <div className="col-6">{formatDateTime(client.createdAt)}</div>
          </div>
        </div>
      </div>

      {/* Previous ITFA Filings */}
      <div className="glass mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="mb-0">ITFA Filings Across Assessment Years</h3>
          <Link to={`/filings/new?clientId=${client.id}`} className="btn-itfa btn-sm-itfa btn-gold">
            + Add Assessment Year Filing
          </Link>
        </div>
        <div className="table-wrap">
          <table className="itfa-table">
            <thead>
              <tr>
                <th>Assessment Year</th>
                <th>Income Type</th>
                <th>Total Income</th>
                <th>Payable / Refund</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center muted py-4">
                    No ITFA filings recorded for this taxpayer yet.
                  </td>
                </tr>
              ) : (
                filings.map((f) => (
                  <tr key={f.id}>
                    <td className="fw-semibold">{f.assessmentYear}</td>
                    <td>{f.incomeType}</td>
                    <td>{formatLKR(f.calculation?.totalIncome)}</td>
                    <td>
                      {!f.calculation?.rulesVerified ? (
                        <span className="badge-itfa warn">Unverified Rules</span>
                      ) : f.calculation?.refundAmount > 0 ? (
                        <span className="text-success fw-semibold">
                          Refund {formatLKR(f.calculation.refundAmount)}
                        </span>
                      ) : (
                        <span className="text-warning fw-semibold">
                          Payable {formatLKR(f.calculation?.balanceTaxPayable)}
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={f.filingStatus} />
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        <Link to={`/filings/${f.id}`} className="btn-itfa btn-sm-itfa">
                          View
                        </Link>
                        <Link to={`/filings/${f.id}/edit`} className="btn-itfa btn-sm-itfa">
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Taxpayer Documents & Activity History */}
      <div className="grid g2">
        <div className="glass">
          <h3 className="mb-3">Taxpayer Documents ({documents.length})</h3>
          {documents.length === 0 ? (
            <p className="muted mb-0">No documents uploaded for this taxpayer.</p>
          ) : (
            <div className="table-wrap">
              <table className="itfa-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Year</th>
                    <th>File</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((d) => (
                    <tr key={d.id}>
                      <td><span className="badge-itfa cyan">{d.documentType}</span></td>
                      <td>{d.assessmentYear || '—'}</td>
                      <td className="small">{d.fileName}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-itfa btn-sm-itfa"
                          onClick={() => setPreviewDoc(d)}
                        >
                          Preview
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass">
          <h3 className="mb-3">Activity &amp; Status History</h3>
          {history.length === 0 && auditLogs.length === 0 ? (
            <p className="muted mb-0">No activity recorded yet.</p>
          ) : (
            <ul className="timeline mb-0">
              {history.map((h) => (
                <li key={h.id}>
                  <div className="fw-semibold small">
                    Status: {h.previousStatus} &rarr; {h.newStatus} ({h.assessmentYear})
                  </div>
                  <div className="small muted">
                    By {h.changedByStaffName} • {formatDateTime(h.changedAt)}
                  </div>
                  {h.remarks && <div className="small mt-1">{h.remarks}</div>}
                </li>
              ))}
              {auditLogs.slice(0, 8).map((l) => (
                <li key={l.id}>
                  <div className="fw-semibold small">{l.action}</div>
                  <div className="small">{l.description}</div>
                  <div className="small muted">
                    By {l.staffName} • {formatDateTime(l.createdAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <DocumentPreviewModal docItem={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
