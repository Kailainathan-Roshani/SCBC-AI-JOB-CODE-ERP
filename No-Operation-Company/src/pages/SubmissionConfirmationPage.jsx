import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { SubmissionConfirmation } from '../components/SubmissionConfirmation/SubmissionConfirmation';
import { retrieveFormRecord } from '../services/firestoreService';
import '../styles/buttons.css';
import '../styles/formSections.css';

export function SubmissionConfirmationPage() {
  const { submissionId } = useParams();
  const navigate = useNavigate();
  const [fetchState, setFetchState] = useState({ id: null, record: null, error: '' });

  useEffect(() => {
    let cancelled = false;
    retrieveFormRecord(submissionId)
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setFetchState({
            id: submissionId,
            record: null,
            error: `No CTFN application record found for ID "${submissionId}".`,
          });
        } else {
          setFetchState({ id: submissionId, record: res, error: '' });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchState({ id: submissionId, record: null, error: err.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  const loading = fetchState.id !== submissionId;
  const record = loading ? null : fetchState.record;
  const error = loading ? '' : fetchState.error;

  if (loading) {
    return (
      <section className="glass" aria-label="Loading submission confirmation">
        <div className="empty-box">
          <Loader2 size={26} className="ctfn-spin" color="#22D3EE" />
          <span>Loading submission confirmation from Cloud Firestore...</span>
        </div>
      </section>
    );
  }

  if (error || !record) {
    return (
      <section className="glass" aria-label="Confirmation unavailable">
        <div className="notice error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error || 'Submission confirmation could not be loaded.'}</span>
        </div>
        <button type="button" className="btn" onClick={() => navigate('/')}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>
      </section>
    );
  }

  return (
    <SubmissionConfirmation
      submissionResult={{
        submissionId: record.submissionId,
        referenceNumber: record.referenceNumber,
        submittedAt: record.submittedAtIso || record.updatedAtIso || record.createdAtIso || '',
        status: record.statusLabel,
      }}
      formData={record}
      onStartNewFiling={() => navigate('/form?new=1')}
      onGoToDashboard={() => navigate('/')}
      onViewDetails={() => navigate(`/applications/${record.submissionId}`)}
    />
  );
}
