import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import Form13Summary from "../components/Form13Summary.jsx";
import { loadForm13Application } from "../utils/form13Storage.js";

export default function Form13View() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchRecord() {
      setLoading(true);
      setError("");
      const data = await loadForm13Application(id);
      if (cancelled) return;
      if (!data) {
        setError("Form 13 application not found.");
      } else {
        setRecord(data);
      }
      setLoading(false);
    }
    fetchRecord();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!loading && record && searchParams.get("print") === "1") {
      const timer = setTimeout(() => {
        window.print();
        setSearchParams({}, { replace: true });
      }, 250);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [loading, record, searchParams, setSearchParams]);

  return (
    <Layout activeItem="form13-dashboard">
      <div className="form13-root">
        {toast && (
          <div className="flash-wrap no-print">
            <div className={`flash ${toast.type}`}>
              <span>{toast.message}</span>
              <button type="button" onClick={() => setToast(null)}>
                &times;
              </button>
            </div>
          </div>
        )}

        <div className="page-heading no-print">
          <div>
            <div className="eyebrow">Form 13 &ndash; Application Record</div>
            <h1>Form 13 Application Details</h1>
            <p className="muted">Reference: {record?.refNo || id}</p>
          </div>
          <div className="row">
            <Link to="/" className="btn">
              Back to Dashboard
            </Link>
            <Link to={`/form13/${id}`} className="btn">
              Edit Form 13
            </Link>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => window.print()}
              disabled={!record}
            >
              Print Form 13
            </button>
          </div>
        </div>

        {loading ? (
          <div className="glass form-shell">
            <p className="muted">Loading Form 13 application...</p>
          </div>
        ) : error ? (
          <div className="notice">{error}</div>
        ) : (
          <Form13Summary
            applicationId={id}
            refNo={record.refNo}
            status={record.status}
            formData={record.formData || {}}
            documents={record.documents || {}}
            showDeclarationDetails
            showToast={(message, type = "info") => setToast({ message, type })}
          />
        )}
      </div>
    </Layout>
  );
}
