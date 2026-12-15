import { CreditCard, Edit3 } from 'lucide-react';
import { formatCurrencyLkr } from '../utils/formatters.js';

export default function PaymentInfoCard({
  payment = {},
  canEdit = false,
  onEdit,
}) {
  return (
    <div className="scbc-panel h-100">
      <div className="scbc-panel-header">
        <div className="d-flex align-items-center gap-2">
          <CreditCard size={18} className="text-warning" />
          <h6 className="mb-0 fw-semibold">Payment Information</h6>
        </div>
        {canEdit && onEdit && (
          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-inline-flex align-items-center gap-1 scbc-no-print"
            onClick={onEdit}
          >
            <Edit3 size={14} />
            Update Payment
          </button>
        )}
      </div>

      <div className="scbc-panel-body">
        <div className="row g-3">
          <div className="col-6">
            <div className="scbc-detail-label">Applicable</div>
            <div className="scbc-detail-value">
              {payment.applicable ? 'Applicable' : 'Not Applicable'}
            </div>
          </div>
          <div className="col-6">
            <div className="scbc-detail-label">Payment Status</div>
            <div className="scbc-detail-value">{payment.status || 'Not Required'}</div>
          </div>
          <div className="col-6">
            <div className="scbc-detail-label">Amount</div>
            <div className="scbc-detail-value">
              {payment.applicable ? formatCurrencyLkr(payment.amount) : '—'}
            </div>
          </div>
          <div className="col-6">
            <div className="scbc-detail-label">Receipt Number</div>
            <div className="scbc-detail-value">{payment.receiptNumber || '—'}</div>
          </div>
          <div className="col-6">
            <div className="scbc-detail-label">Payment Date</div>
            <div className="scbc-detail-value">{payment.paymentDate || '—'}</div>
          </div>
          <div className="col-6">
            <div className="scbc-detail-label">Method</div>
            <div className="scbc-detail-value">{payment.paymentMethod || '—'}</div>
          </div>
          {payment.remarks && (
            <div className="col-12">
              <div className="scbc-detail-label">Payment Remarks</div>
              <div className="scbc-detail-value">{payment.remarks}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
