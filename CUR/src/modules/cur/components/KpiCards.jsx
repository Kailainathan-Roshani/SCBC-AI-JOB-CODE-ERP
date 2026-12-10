import { STATUS } from '../constants.js';

const countByStatus = (apps, status) => apps.filter((a) => a.status === status).length;

export default function KpiCards({ apps = [] }) {
  const cards = [
    { label: 'Total Applications', value: apps.length, tone: 'primary' },
    {
      label: 'Pending Verification',
      value: countByStatus(apps, STATUS.PENDING_VERIFICATION),
      tone: 'warning',
    },
    {
      label: 'Correction Required',
      value: countByStatus(apps, STATUS.CORRECTION_REQUIRED),
      tone: 'danger',
    },
    {
      label: 'Submitted to Customs',
      value: countByStatus(apps, STATUS.SUBMITTED_TO_CUSTOMS),
      tone: 'info',
    },
    {
      label: 'Completed',
      value: countByStatus(apps, STATUS.COMPLETED),
      tone: 'success',
    },
  ];

  return (
    <div className="row g-3 mb-4">
      {cards.map((c) => (
        <div className="col-6 col-md-4 col-xl" key={c.label}>
          <div className={`card h-100 border-${c.tone}`}>
            <div className="card-body">
              <div className="text-muted small">{c.label}</div>
              <div className={`display-6 text-${c.tone}`}>{c.value}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
