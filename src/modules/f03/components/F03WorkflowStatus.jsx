import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileEdit,
  RotateCcw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ALLOWED_TRANSITIONS, ROLES, SENSITIVE_STATUSES } from '../utils/f03Constants.js';
import { formatDateTime } from '../utils/formatters.js';

const STATUS_META = {
  Draft: { cls: 'f03-badge-draft', Icon: FileEdit },
  'Awaiting ROC Prior Approval': { cls: 'f03-badge-awaiting', Icon: Clock },
  'Prior Approval Received': { cls: 'f03-badge-prior', Icon: CheckCircle2 },
  'Special Resolution Passed': { cls: 'f03-badge-sr', Icon: FileCheck2 },
  'Submitted to ROC': { cls: 'f03-badge-submitted', Icon: Send },
  'Resubmission Required': { cls: 'f03-badge-resubmit', Icon: RotateCcw },
  Approved: { cls: 'f03-badge-approved', Icon: CheckCircle2 },
  Rejected: { cls: 'f03-badge-rejected', Icon: XCircle },
  Completed: { cls: 'f03-badge-completed', Icon: FileCheck2 },
};

export function F03StatusBadge({ status = 'Draft' }) {
  const meta = STATUS_META[status] || STATUS_META.Draft;
  const Icon = meta.Icon;
  return (
    <span className={`f03-badge ${meta.cls}`}>
      <Icon size={12} />
      <span>{status}</span>
    </span>
  );
}

export default function F03WorkflowStatus({
  app,
  userRole,
  onSelectTransition,
}) {
  const current = app?.currentStatus || 'Draft';
  const nextOptions = ALLOWED_TRANSITIONS[current] || [];

  return (
    <div className="f03-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 4 }}>Current Workflow Status</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <F03StatusBadge status={current} />
            {app?.previousStatus && (
              <span style={{ fontSize: 12, color: '#94A3B8' }}>
                Previous: <strong>{app.previousStatus}</strong>
              </span>
            )}
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#94A3B8', textAlign: 'right' }}>
          {app?.statusChangedByName && (
            <div>Changed by: <strong style={{ color: '#22D3EE' }}>{app.statusChangedByName}</strong></div>
          )}
          {app?.statusChangedAt && (
            <div>Changed at: {formatDateTime(app.statusChangedAt)}</div>
          )}
        </div>
      </div>

      {nextOptions.length > 0 && onSelectTransition && (
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8', marginBottom: 8 }}>
            Available Next Stages
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {nextOptions.map((target) => {
              const needsAdmin = SENSITIVE_STATUSES.includes(target) && userRole !== ROLES.ADMIN;
              const isDanger = target === 'Rejected' || target === 'Resubmission Required';
              const isSuccess = target === 'Approved' || target === 'Completed';
              const cls = isDanger
                ? 'f03-btn f03-btn-danger'
                : isSuccess
                ? 'f03-btn f03-btn-emerald'
                : 'f03-btn f03-btn-gold';

              return (
                <button
                  key={target}
                  type="button"
                  className={cls}
                  disabled={needsAdmin}
                  title={needsAdmin ? 'Admin role required for final approval/rejection/completion' : undefined}
                  onClick={() => onSelectTransition(target)}
                >
                  {needsAdmin && <ShieldAlert size={14} />}
                  <span>Move to: {target}</span>
                </button>
              );
            })}
          </div>
          {userRole !== ROLES.ADMIN && nextOptions.some((t) => SENSITIVE_STATUSES.includes(t)) && (
            <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertCircle size={13} color="#EAB308" />
              Final statuses (Approved, Rejected, Completed) require an Admin user.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
