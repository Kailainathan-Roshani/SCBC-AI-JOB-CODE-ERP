import React from 'react';
import { Banknote, CheckCircle2, Edit3, Info } from 'lucide-react';
import { ITFD_DOCUMENT_CATEGORIES } from '../../constants/documents';
import {
  IDENTIFICATION_TYPE,
  PAYMENT_STATUS_LIST,
} from '../../constants/statuses';
import { formatDate, formatLkr } from '../../utils/formatters';
import { calculateFeeTotals, calculateIncomeTotals } from '../../utils/formModel';

export default function Step5FeeReviewSubmit({
  form,
  errors,
  onChange,
  onJumpToStep,
  confirmed,
  onConfirmedChange,
}) {
  const incomeTotals = calculateIncomeTotals(form);
  const feeTotals = calculateFeeTotals(form);

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3">
        <Banknote size={18} className="text-warning" />
        <h3 className="h6 mb-0 fw-bold">
          Step 5 — Fee, Payment, Review & Submit
        </h3>
      </div>

      <div className="itfd-notice itfd-notice-cyan mb-3">
        <Info size={16} className="flex-shrink-0 mt-1" />
        <div className="small">
          All Government and Service fees must be entered manually unless fixed
          values are verified in the SOP. Payment tracking is for internal
          recording only (no external payment gateway).
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <label
            htmlFor="governmentFee"
            className="form-label itfd-form-label"
          >
            Government Fee (LKR)
          </label>
          <input
            id="governmentFee"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.governmentFee ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.governmentFee}
            onChange={(e) => onChange('governmentFee', e.target.value)}
          />
          {errors.governmentFee && (
            <div className="itfd-field-error">{errors.governmentFee}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label htmlFor="serviceFee" className="form-label itfd-form-label">
            Service Fee (LKR)
          </label>
          <input
            id="serviceFee"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.serviceFee ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.serviceFee}
            onChange={(e) => onChange('serviceFee', e.target.value)}
          />
          {errors.serviceFee && (
            <div className="itfd-field-error">{errors.serviceFee}</div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label className="form-label itfd-form-label">
            Automatically Calculated Total Fee
          </label>
          <div className="form-control itfd-input fw-bold text-warning">
            {formatLkr(feeTotals.totalFee)}
          </div>
          {errors.totalFee && (
            <div className="itfd-field-error">{errors.totalFee}</div>
          )}
        </div>

        <div className="col-12 col-md-3">
          <label htmlFor="paymentStatus" className="form-label itfd-form-label">
            Payment Status *
          </label>
          <select
            id="paymentStatus"
            className={`form-select itfd-select ${
              errors.paymentStatus ? 'is-invalid' : ''
            }`}
            value={form.paymentStatus}
            onChange={(e) => onChange('paymentStatus', e.target.value)}
          >
            {PAYMENT_STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.paymentStatus && (
            <div className="itfd-field-error">{errors.paymentStatus}</div>
          )}
        </div>

        <div className="col-12 col-md-3">
          <label htmlFor="paidAmount" className="form-label itfd-form-label">
            Paid Amount (LKR)
          </label>
          <input
            id="paidAmount"
            type="number"
            min="0"
            step="0.01"
            className={`form-control itfd-input ${
              errors.paidAmount ? 'is-invalid' : ''
            }`}
            placeholder="0.00"
            value={form.paidAmount}
            onChange={(e) => onChange('paidAmount', e.target.value)}
          />
          {errors.paidAmount && (
            <div className="itfd-field-error">{errors.paidAmount}</div>
          )}
        </div>

        <div className="col-12 col-md-3">
          <label htmlFor="paymentDate" className="form-label itfd-form-label">
            Payment Date
          </label>
          <input
            id="paymentDate"
            type="date"
            className={`form-control itfd-input ${
              errors.paymentDate ? 'is-invalid' : ''
            }`}
            value={form.paymentDate}
            onChange={(e) => onChange('paymentDate', e.target.value)}
          />
          {errors.paymentDate && (
            <div className="itfd-field-error">{errors.paymentDate}</div>
          )}
        </div>

        <div className="col-12 col-md-3">
          <label htmlFor="receiptNumber" className="form-label itfd-form-label">
            Receipt Number
          </label>
          <input
            id="receiptNumber"
            type="text"
            className={`form-control itfd-input itfd-mono ${
              errors.receiptNumber ? 'is-invalid' : ''
            }`}
            placeholder="Receipt No."
            value={form.receiptNumber}
            onChange={(e) => onChange('receiptNumber', e.target.value)}
          />
          {errors.receiptNumber && (
            <div className="itfd-field-error">{errors.receiptNumber}</div>
          )}
        </div>
      </div>

      {/* Complete Pre-Submission Review Summary */}
      <div className="itfd-card mb-3">
        <div className="itfd-card-header">
          <h4 className="itfd-card-title">
            <CheckCircle2 size={17} className="text-success" />
            <span>Complete Application Summary (Steps 1–5)</span>
          </h4>
        </div>

        <div className="p-3 d-flex flex-column gap-3 small">
          {/* Step 1 Summary */}
          <div className="itfd-panel p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="text-warning">
                1. Director Personal Details
              </strong>
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost py-0 px-2 d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep(1)}
              >
                <Edit3 size={12} /> Edit
              </button>
            </div>
            <div className="row g-2">
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">Full Name</span>
                <span>{form.directorFullName || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  {form.identificationType === IDENTIFICATION_TYPE.PASSPORT
                    ? 'Passport Number'
                    : 'NIC Number'}
                </span>
                <span className="itfd-mono">
                  {form.identificationType === IDENTIFICATION_TYPE.PASSPORT
                    ? form.passportNumber || '—'
                    : form.nicNumber || '—'}
                </span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">Personal TIN</span>
                <span className="itfd-mono">{form.personalTin || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">Contact</span>
                <span>{form.contactNumber || '—'}</span>
              </div>
              <div className="col-md-8">
                <span className="itfd-text-secondary d-block">
                  Residential Address
                </span>
                <span>{form.residentialAddress || '—'}</span>
              </div>
            </div>
          </div>

          {/* Step 2 Summary */}
          <div className="itfd-panel p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="text-warning">2. Linked Company Details</strong>
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost py-0 px-2 d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep(2)}
              >
                <Edit3 size={12} /> Edit
              </button>
            </div>
            <div className="row g-2">
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">Company Name</span>
                <span>{form.companyName || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  PV Registration Number
                </span>
                <span className="itfd-mono">
                  {form.pvRegistrationNumber || '—'}
                </span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Appointment Date
                </span>
                <span>{formatDate(form.directorAppointmentDate)}</span>
              </div>
              <div className="col-12">
                <span className="itfd-text-secondary d-block">
                  Company Address
                </span>
                <span>{form.companyAddress || '—'}</span>
              </div>
            </div>
          </div>

          {/* Step 3 Summary */}
          <div className="itfd-panel p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="text-warning">3. Director Income Details</strong>
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost py-0 px-2 d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep(3)}
              >
                <Edit3 size={12} /> Edit
              </button>
            </div>
            <div className="row g-2">
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Assessment Year
                </span>
                <span>{form.assessmentYear || '—'}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">Director Fees</span>
                <span>{formatLkr(incomeTotals.directorFees)}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Salary from Company
                </span>
                <span>{formatLkr(incomeTotals.salaryFromCompany)}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Dividend Income
                </span>
                <span>{formatLkr(incomeTotals.dividendIncome)}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Other Personal Income
                </span>
                <span>{formatLkr(incomeTotals.otherPersonalIncome)}</span>
              </div>
              <div className="col-md-4">
                <span className="itfd-text-secondary d-block">
                  Total Declared Income
                </span>
                <span className="fw-bold text-warning">
                  {formatLkr(incomeTotals.totalDeclaredIncome)}
                </span>
              </div>
            </div>
          </div>

          {/* Step 4 Summary */}
          <div className="itfd-panel p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="text-warning">4. Supporting Documents</strong>
              <button
                type="button"
                className="btn btn-sm btn-itfd-ghost py-0 px-2 d-inline-flex align-items-center gap-1"
                onClick={() => onJumpToStep(4)}
              >
                <Edit3 size={12} /> Edit
              </button>
            </div>
            <div className="row g-2">
              {ITFD_DOCUMENT_CATEGORIES.map((cat) => {
                const entry = form.documents?.[cat.key];
                return (
                  <div key={cat.key} className="col-md-6">
                    <span className="itfd-text-secondary d-block">
                      {cat.label}
                    </span>
                    <span>
                      {entry?.availabilityStatus || 'Pending'}
                      {entry?.file?.fileName
                        ? ` — ${entry.file.fileName}`
                        : entry?.referenceNote
                        ? ` (${entry.referenceNote})`
                        : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 5 Summary */}
          <div className="itfd-panel p-3">
            <strong className="text-warning d-block mb-2">
              5. Fee & Payment Summary
            </strong>
            <div className="row g-2">
              <div className="col-md-3">
                <span className="itfd-text-secondary d-block">
                  Government Fee
                </span>
                <span>{formatLkr(feeTotals.governmentFee)}</span>
              </div>
              <div className="col-md-3">
                <span className="itfd-text-secondary d-block">Service Fee</span>
                <span>{formatLkr(feeTotals.serviceFee)}</span>
              </div>
              <div className="col-md-3">
                <span className="itfd-text-secondary d-block">Total Fee</span>
                <span className="fw-bold text-warning">
                  {formatLkr(feeTotals.totalFee)}
                </span>
              </div>
              <div className="col-md-3">
                <span className="itfd-text-secondary d-block">
                  Payment Status
                </span>
                <span>
                  {form.paymentStatus} ({formatLkr(feeTotals.paidAmount)} paid)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <label className="itfd-panel p-3 d-flex align-items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          className="form-check-input mt-1"
          checked={confirmed}
          onChange={(e) => onConfirmedChange(e.target.checked)}
        />
        <span className="small">
          I confirm that all Director Personal Details, Linked Company Details,
          Income Figures, Supporting Document Checklist/Files, and Fee/Payment
          entries reviewed above are accurate and ready for verification.
        </span>
      </label>
    </div>
  );
}
