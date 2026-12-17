import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import Form13StatusBadge from "../components/Form13StatusBadge.jsx";
import {
  createForm13Draft,
  deleteForm13Application,
  getSortedLocalForm13List,
  getTimestampMillis,
  subscribeForm13Applications,
} from "../utils/form13Storage.js";
import { isFirebaseConfigured } from "../utils/firestoreSync.js";

const CURRENT_YEAR = new Date().getFullYear();

function FilePlusIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="12" y1="18" x2="12" y2="12" />
      <line x1="9" y1="15" x2="15" y2="15" />
    </svg>
  );
}

function FileTextIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function EditStatIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function ViewIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function getRecordYear(item) {
  const candidate =
    item.approvedAt ||
    item.submittedAt ||
    item.formData?.effectiveDate ||
    item.createdAt;
  const millis = getTimestampMillis(candidate);
  if (!millis) return CURRENT_YEAR;
  return new Date(millis).getFullYear();
}

function formatEffectiveDate(value) {
  if (!value) return "—";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Form13Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const firebaseReady = isFirebaseConfigured();

  const [applications, setApplications] = useState(() =>
    firebaseReady ? [] : getSortedLocalForm13List()
  );
  const [loading, setLoading] = useState(firebaseReady);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState("");
  const [flash, setFlash] = useState(() => location.state?.flash || "");

  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const unsubscribe = subscribeForm13Applications({
      onData: (rows) => {
        setApplications(rows);
        setLoading(false);
      },
      onError: (msg) => {
        setNotice(msg);
        setLoading(false);
      },
    });
    return unsubscribe;
  }, []);

  const stats = useMemo(() => {
    return applications.reduce(
      (acc, item) => {
        const status = (item.status || "Draft").trim().toLowerCase();
        acc.total += 1;
        if (status === "draft") acc.drafts += 1;
        else if (status === "pending review" || status === "pending") {
          acc.pendingReview += 1;
        } else if (
          status === "approved" &&
          getRecordYear(item) === CURRENT_YEAR
        ) {
          acc.approvedThisYear += 1;
        }
        return acc;
      },
      { total: 0, drafts: 0, pendingReview: 0, approvedThisYear: 0 }
    );
  }, [applications]);

  const visibleApplications = useMemo(
    () => (showAll ? applications : applications.slice(0, 6)),
    [applications, showAll]
  );

  async function handleNewForm13() {
    if (creating) return;
    setCreating(true);
    try {
      const existingRefs = applications.map((item) => item.refNo);
      const newId = await createForm13Draft(existingRefs);
      navigate(`/form13/${newId}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const targetRef = deleteTarget.refNo || deleteTarget.id;
    try {
      await deleteForm13Application(deleteTarget);
      setApplications((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setFlash(`Form 13 application (${targetRef}) deleted.`);
    } catch (err) {
      setNotice(err?.message || "Deleted locally; cloud cleanup failed.");
      setApplications((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  return (
    <Layout activeItem="form13-dashboard">
      <div className="form13-root">
        {flash && (
          <div className="flash-wrap">
            <div className="flash success">
              <span>{flash}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setFlash("")}
              >
                &times;
              </button>
            </div>
          </div>
        )}

        <div className="page-heading">
          <div>
            <div className="eyebrow">
              Form 13 &ndash; Notice of Change of Registered Office Address
            </div>
            <h1>Form 13 Dashboard</h1>
            <p>
              Companies Act No. 07 of 2007 &middot; Manage registered office
              address change filings
            </p>
          </div>

          <button
            type="button"
            className="btn btn-gold"
            onClick={handleNewForm13}
            disabled={creating}
          >
            <FilePlusIcon />
            <span>{creating ? "Creating..." : "New Form 13"}</span>
          </button>
        </div>

        {notice && <div className="notice">{notice}</div>}

        <section className="stats-grid" aria-label="Form 13 Statistics">
          <div className="stat-card glass reveal">
            <div className="stat-icon gold" aria-hidden="true">
              <FileTextIcon />
            </div>
            <div>
              <div className="eyebrow">Total Applications</div>
              <div className="stat">
                {loading ? "—" : stats.total}
                <small>All Form 13 filings</small>
              </div>
            </div>
          </div>

          <div className="stat-card glass reveal">
            <div className="stat-icon cyan" aria-hidden="true">
              <EditStatIcon />
            </div>
            <div>
              <div className="eyebrow">Drafts</div>
              <div className="stat">
                {loading ? "—" : stats.drafts}
                <small>In-progress applications</small>
              </div>
            </div>
          </div>

          <div className="stat-card glass reveal">
            <div className="stat-icon gold" aria-hidden="true">
              <ClockIcon />
            </div>
            <div>
              <div className="eyebrow">Pending Review</div>
              <div className="stat">
                {loading ? "—" : stats.pendingReview}
                <small>Submitted &amp; awaiting review</small>
              </div>
            </div>
          </div>

          <div className="stat-card glass reveal">
            <div className="stat-icon green" aria-hidden="true">
              <CheckCircleIcon />
            </div>
            <div>
              <div className="eyebrow">Approved This Year</div>
              <div className="stat">
                {loading ? "—" : stats.approvedThisYear}
                <small>Year {CURRENT_YEAR}</small>
              </div>
            </div>
          </div>
        </section>

        <section className="glass panel-card">
          <div className="panel-heading">
            <div>
              <h2>Recent Form 13 Applications</h2>
              <p>Real-time Form 13 registered office address change filings</p>
            </div>
            {applications.length > 6 ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll ? "Show Recent" : "View All"}
              </button>
            ) : (
              <span className="badge muted">{applications.length} records</span>
            )}
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading Form 13 applications...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon" aria-hidden="true">
                <FileTextIcon />
              </div>
              <h3>No Form 13 Applications Yet</h3>
              <p>
                Click &ldquo;New Form 13&rdquo; to file a Notice of Change of
                Registered Office Address.
              </p>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={handleNewForm13}
                disabled={creating}
              >
                <FilePlusIcon />
                <span>Create First Form 13</span>
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Company</th>
                    <th>Effective Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleApplications.map((item) => {
                    const companyName =
                      item.companyName || item.formData?.companyName || "—";
                    const companyMeta =
                      item.companyRegNo ||
                      item.formData?.companyRegNo ||
                      item.formData?.companyType ||
                      "";
                    const effectiveDate =
                      item.effectiveDate || item.formData?.effectiveDate || "";

                    return (
                      <tr
                        key={item.id}
                        onClick={() => navigate(`/form13/${item.id}/view`)}
                      >
                        <td>
                          <strong>{item.refNo || item.id}</strong>
                        </td>
                        <td>
                          {companyName}
                          {companyMeta && (
                            <small className="table-sub">{companyMeta}</small>
                          )}
                        </td>
                        <td>{formatEffectiveDate(effectiveDate)}</td>
                        <td>
                          <Form13StatusBadge status={item.status} />
                        </td>
                        <td>
                          <div className="row table-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              title="View application"
                              aria-label={`View ${item.refNo || item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/form13/${item.id}/view`);
                              }}
                            >
                              <ViewIcon />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit application"
                              aria-label={`Edit ${item.refNo || item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/form13/${item.id}`);
                              }}
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Print application"
                              aria-label={`Print ${item.refNo || item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/form13/${item.id}/view?print=1`);
                              }}
                            >
                              <PrintIcon />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Delete application"
                              aria-label={`Delete ${item.refNo || item.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(item);
                              }}
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {deleteTarget && (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <div className="glass modal-card">
              <h3 id="delete-modal-title">Delete Form 13 Application</h3>
              <p>
                Are you sure you want to permanently delete{" "}
                <strong>{deleteTarget.refNo || deleteTarget.id}</strong>
                {deleteTarget.companyName || deleteTarget.formData?.companyName
                  ? ` (${deleteTarget.companyName || deleteTarget.formData?.companyName})`
                  : ""}
                ? This action cannot be undone.
              </p>
              <div className="row" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger-solid"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
