import { useEffect, useMemo, useState } from 'react';
import { CTR_DOCUMENT_STATUS, CTR_PAYMENT_STATUS, CTR_STATUS } from '../constants';
import { ctrRepository } from '../services/ctrRepository';

export function computeApplicationKpis(applications = []) {
  const counts = {
    total: applications.length,
    drafts: 0,
    pendingVerification: 0,
    correctionRequired: 0,
    inRamisPipeline: 0,
    completed: 0,
    rejected: 0,
    documentPending: 0,
    totalFeeAmount: 0,
    totalCollectedAmount: 0,
    unpaidCount: 0,
  };

  for (const app of applications) {
    switch (app.status) {
      case CTR_STATUS.DRAFT:
        counts.drafts += 1;
        break;
      case CTR_STATUS.PENDING_VERIFICATION:
      case CTR_STATUS.RESUBMITTED:
        counts.pendingVerification += 1;
        break;
      case CTR_STATUS.CORRECTION_REQUIRED:
        counts.correctionRequired += 1;
        break;
      case CTR_STATUS.VERIFIED:
      case CTR_STATUS.RAMIS_SUBMITTED:
      case CTR_STATUS.TIN_RECORDED:
        counts.inRamisPipeline += 1;
        break;
      case CTR_STATUS.COMPLETED:
        counts.completed += 1;
        break;
      case CTR_STATUS.REJECTED:
        counts.rejected += 1;
        break;
      default:
        break;
    }

    const docStatus = app.documentSummary?.status;
    if (docStatus !== CTR_DOCUMENT_STATUS.COMPLETE) {
      counts.documentPending += 1;
    }

    counts.totalFeeAmount += Number(app.fees?.totalFee || 0);
    counts.totalCollectedAmount += Number(app.payment?.amountPaid || 0);
    if (app.payment?.status !== CTR_PAYMENT_STATUS.PAID) {
      counts.unpaidCount += 1;
    }
  }

  return counts;
}

export function useCTRApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = ctrRepository.subscribeApplications(
      (rows) => {
        setApplications(rows);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || 'Unable to load CTR applications.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const kpis = useMemo(() => computeApplicationKpis(applications), [applications]);

  return {
    applications,
    kpis,
    loading,
    error,
  };
}
