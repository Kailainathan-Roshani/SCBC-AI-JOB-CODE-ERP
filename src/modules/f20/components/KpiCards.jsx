import { STATUS } from '../constants/f20Constants.js';

const count = (apps, ...statuses) => apps.filter((a) => statuses.includes(a.status)).length;

export default function KpiCards({ apps }) {
  const cards = [
    { label: 'Total Applications', value: apps.length, tone: 'primary' },
    { label: 'Draft', value: count(apps, STATUS.DRAFT), tone: 'secondary' },
    { label: 'Submitted / Resubmitted', value: count(apps, STATUS.SUBMITTED, STATUS.RESUBMITTED), tone: 'info' },
    { label: 'Under Review', value: count(apps, STATUS.UNDER_REVIEW), tone: 'primary' },
    { label: 'Correction Required', value: count(apps, STATUS.CORRECTION), tone: 'warning' },
    { label: 'Approved', value: count(apps, STATUS.APPROVED), tone: 'success' },
    { label: 'Completed', value: count(apps, STATUS.COMPLETED), tone: 'success' },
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
