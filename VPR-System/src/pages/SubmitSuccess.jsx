import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { FiCheckCircle, FiClipboard, FiPlus, FiPrinter } from 'react-icons/fi';
import ReportPaper from '../components/ReportPaper';
import { getApplicationByCode } from '../lib/firestore';
import { isFirebaseConfigured } from '../firebase';

export default function SubmitSuccess() {
  const { code } = useParams();
  const location = useLocation();
  const decodedCode = decodeURIComponent(code || '');

  const [application, setApplication] = useState(
    location.state?.application
      ? {
          clientCode: decodedCode,
          status: 'Pending',
          ...location.state.application,
        }
      : null
  );

  useEffect(() => {
    if (application || !decodedCode || !isFirebaseConfigured()) return;
    getApplicationByCode(decodedCode)
      .then((found) => {
        if (found) setApplication(found);
      })
      .catch(() => {});
  }, [application, decodedCode]);

  return (
    <div className="container main">
      <div className="form-shell">
        <div className="glass no-print" style={{ textAlign: 'center' }}>
          <div className="step-no" style={{ margin: '0 auto 1rem' }}>
            <FiCheckCircle size={20} />
          </div>
          <div className="eyebrow">Application Submitted</div>
          <h1>Thank You — Submission Confirmed</h1>
          <p className="muted">Your Visa Purpose Report application has been recorded in Firestore.</p>

          <div className="price" style={{ margin: '1rem 0' }}>
            {decodedCode}
          </div>

          <div className="notice" style={{ maxWidth: '560px', margin: '1rem auto' }}>
            <strong>Save this ID:</strong> Please record your reference code{' '}
            <strong>{decodedCode}</strong> for future inquiries, employee review, and report
            printing.
          </div>

          <div className="actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn" onClick={() => window.print()}>
              <FiPrinter />
              <span>Print Application</span>
            </button>
            <Link to="/review" className="btn btn-gold">
              <FiClipboard />
              <span>Go to Employee Review</span>
            </Link>
            <Link to="/form" className="btn">
              <FiPlus />
              <span>New Application</span>
            </Link>
          </div>
        </div>

        {application && <ReportPaper application={application} />}
      </div>
    </div>
  );
}
