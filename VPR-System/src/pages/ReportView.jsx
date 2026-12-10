import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiPrinter } from 'react-icons/fi';
import ReportPaper from '../components/ReportPaper';
import { getApplication } from '../lib/firestore';

export default function ReportView() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getApplication(id)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setError('Report record not found.');
        } else {
          setApplication(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load VPR report.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container main">
        <div className="glass empty-state">
          <h4>Preparing Visa Purpose Report</h4>
          <p>Loading assessment data from Firestore...</p>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="container main">
        <div className="glass empty-state">
          <h4>Report Unavailable</h4>
          <p>{error || 'Record not found.'}</p>
          <Link to="/review" className="btn btn-sm">
            Back to Review Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container main">
      <div className="form-shell">
        <div className="page-heading no-print">
          <div>
            <div className="eyebrow">Printable Report</div>
            <h1>{application.clientCode} — Report Preview</h1>
          </div>
          <div className="row">
            <Link to={`/review/${id}`} className="btn">
              <FiArrowLeft />
              <span>Back to Review</span>
            </Link>
            <button type="button" className="btn btn-gold" onClick={() => window.print()}>
              <FiPrinter />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>

        <ReportPaper application={application} />
      </div>
    </div>
  );
}
