import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Plus,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AUDIT_TYPE_OPTIONS,
  CHECKLIST_AREAS,
  CHECKLIST_RESULTS,
  DESIGNATION_OPTIONS,
  OPINION_OPTIONS,
  RECOMMENDATION_STATUSES,
  RISK_LEVELS,
  SECTIONS,
  STATUS_OPTIONS,
  createEmptyChecklistRow,
  createEmptyObservationRow,
  createEmptyRecommendationRow,
} from '../constants/sarConstants';
import {
  MAX_TOTAL_INLINE_BYTES,
  collectInlineBytes,
  formatBytes,
  getAttachmentSummary,
  hasAttachmentContent,
  openOrDownloadAttachment,
} from '../utils/fileHelper';
import { formatCurrencyLkr } from '../utils/idGenerator';
import { downloadSarPdf } from '../utils/pdfGenerator';
import {
  computeTotalFinancialImpact,
  getSectionStatuses,
  validateForSubmission,
  validateSection,
} from '../utils/validation';
import AttachmentControl from './AttachmentControl';

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Completed':
      return 'ok';
    case 'In Progress':
      return 'cyan';
    case 'Rejected':
      return 'bad';
    default:
      return 'warn';
  }
}

export default function WizardSections({
  report,
  setReport,
  activeStep,
  setActiveStep,
  isEditing,
  saving,
  onSave,
  onCancel,
  onPreviewPdf,
  onFlash,
}) {
  const [attemptedSteps, setAttemptedSteps] = useState({});

  const totalInlineBytes = useMemo(() => collectInlineBytes(report), [report]);
  const totalImpact = useMemo(
    () => computeTotalFinancialImpact(report.observations),
    [report.observations]
  );
  const sectionStatuses = useMemo(() => getSectionStatuses(report), [report]);
  const currentValidation = useMemo(
    () => validateSection(activeStep, report),
    [activeStep, report]
  );

  const showErrorsForCurrent = Boolean(attemptedSteps[activeStep]);
  const currentErrors = showErrorsForCurrent ? currentValidation.errors : {};

  const updateClientInfo = (field, value) => {
    setReport((prev) => ({
      ...prev,
      clientInfo: { ...prev.clientInfo, [field]: value },
    }));
  };

  const updateAuditRequest = (field, value) => {
    setReport((prev) => ({
      ...prev,
      auditRequest: { ...prev.auditRequest, [field]: value },
    }));
  };

  const updateFinalReport = (field, value) => {
    setReport((prev) => ({
      ...prev,
      finalReport: { ...prev.finalReport, [field]: value },
    }));
  };

  const updateChecklistRow = (idx, field, value) => {
    setReport((prev) => ({
      ...prev,
      checklist: prev.checklist.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }));
  };

  const addChecklistRow = () => {
    setReport((prev) => ({
      ...prev,
      checklist: [...prev.checklist, createEmptyChecklistRow()],
    }));
  };

  const removeChecklistRow = (idx) => {
    if (report.checklist.length <= 1) {
      onFlash('At least one Audit Checklist item is required.', 'error');
      return;
    }
    setReport((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((_, i) => i !== idx),
    }));
  };

  const updateObservationRow = (idx, field, value) => {
    setReport((prev) => ({
      ...prev,
      observations: prev.observations.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      ),
    }));
  };

  const addObservationRow = () => {
    setReport((prev) => ({
      ...prev,
      observations: [...prev.observations, createEmptyObservationRow()],
    }));
  };

  const removeObservationRow = (idx) => {
    if (report.observations.length <= 1) {
      onFlash('At least one Audit Observation is required.', 'error');
      return;
    }
    setReport((prev) => ({
      ...prev,
      observations: prev.observations.filter((_, i) => i !== idx),
    }));
  };

  const updateRecommendationRow = (idx, field, value) => {
    setReport((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      ),
    }));
  };

  const addRecommendationRow = () => {
    setReport((prev) => ({
      ...prev,
      recommendations: [...prev.recommendations, createEmptyRecommendationRow()],
    }));
  };

  const removeRecommendationRow = (idx) => {
    if (report.recommendations.length <= 1) {
      onFlash('At least one Recommendation is required.', 'error');
      return;
    }
    setReport((prev) => ({
      ...prev,
      recommendations: prev.recommendations.filter((_, i) => i !== idx),
    }));
  };

  const updateDocumentAttachment = (idx, attachment) => {
    setReport((prev) => ({
      ...prev,
      documents: prev.documents.map((docItem, i) =>
        i === idx ? { ...docItem, attachment } : docItem
      ),
    }));
  };

  const handleNext = () => {
    setAttemptedSteps((prev) => ({ ...prev, [activeStep]: true }));
    if (!currentValidation.valid) {
      onFlash('Please complete all required fields in this section before continuing.', 'error');
      return;
    }
    setActiveStep((s) => Math.min(SECTIONS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setActiveStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (index) => {
    setActiveStep(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    const check = validateForSubmission(report);
    const nextAttempted = {};
    for (let i = 0; i <= 6; i += 1) nextAttempted[i] = true;
    setAttemptedSteps(nextAttempted);

    if (!check.allRequiredValid) {
      const targetSection = SECTIONS[check.firstInvalidIndex];
      onFlash(
        `Validation failed in Section ${targetSection.number}: ${targetSection.title}. Please resolve highlighted errors.`,
        'error'
      );
      setActiveStep(check.firstInvalidIndex);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    await onSave(report);
  };

  const currentSection = SECTIONS[activeStep];
  const progressPercent = Math.round(((activeStep + 1) / SECTIONS.length) * 100);
  const inlineUsagePercent = Math.min(
    100,
    Math.round((totalInlineBytes / MAX_TOTAL_INLINE_BYTES) * 100)
  );

  return (
    <div className="reveal">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {isEditing ? 'Edit Society Audit Report' : 'New Society Audit Request'}
          </span>
          <h1>{currentSection.title}</h1>
          <p>
            Request Reference: <strong>{report.auditRequest.requestId}</strong> &bull; Client ID:{' '}
            <strong>{report.clientInfo.clientId}</strong>
          </p>
        </div>
        <div className="row">
          <span className={`badge ${getStatusBadgeClass(report.status)}`}>{report.status}</span>
          <button type="button" className="btn btn-sm" onClick={onCancel}>
            <ArrowLeft size={15} /> Back to Dashboard
          </button>
        </div>
      </div>

      <div className="glass form-shell">
        {/* Topline + Progress Bar */}
        <div className="form-topline">
          <div>
            <span className="badge gold">
              Section {currentSection.number} of {SECTIONS.length}
            </span>
            <h2>{currentSection.chipLabel}</h2>
            <p>
              Reference ID: <strong>{report.auditRequest.requestId}</strong> &bull; Client ID:{' '}
              <strong>{report.clientInfo.clientId}</strong>
            </p>
          </div>

          <div className="form-progress">
            <strong>{progressPercent}% Complete</strong>
            <div className="progress">
              <div style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>

        {/* Horizontal Step Chips */}
        <div className="steps step-scroll" role="tablist" aria-label="Report Sections">
          {SECTIONS.map((sec, idx) => {
            const isValid = idx < 7 ? sectionStatuses[idx].valid : false;
            const isActive = idx === activeStep;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`step-chip ${isActive ? 'active' : isValid ? 'done' : ''}`}
                onClick={() => handleJumpToStep(idx)}
              >
                {sec.chipLabel}
              </button>
            );
          })}
        </div>

        {/* SECTION 1: SOCIETY INFORMATION */}
        {activeStep === 0 && (
          <div className="form-grid">
            <div className="field">
              <label htmlFor="clientId">Client ID (Auto-generated)</label>
              <input
                id="clientId"
                type="text"
                className="readonly-input"
                value={report.clientInfo.clientId}
                readOnly
              />
            </div>

            <div className={`field ${currentErrors.societyName ? 'has-error' : ''}`}>
              <label htmlFor="societyName">Society Name *</label>
              <input
                id="societyName"
                type="text"
                maxLength={150}
                placeholder="e.g. Greenfield Community Welfare Society"
                value={report.clientInfo.societyName}
                onChange={(e) => updateClientInfo('societyName', e.target.value)}
              />
              {currentErrors.societyName && <p className="err">{currentErrors.societyName}</p>}
            </div>

            <div className={`field ${currentErrors.registrationNo ? 'has-error' : ''}`}>
              <label htmlFor="registrationNo">Registration No. *</label>
              <input
                id="registrationNo"
                type="text"
                maxLength={40}
                placeholder="e.g. SOC/REG/2021/0412"
                value={report.clientInfo.registrationNo}
                onChange={(e) => updateClientInfo('registrationNo', e.target.value)}
              />
              {currentErrors.registrationNo && <p className="err">{currentErrors.registrationNo}</p>}
            </div>

            <div className={`field ${currentErrors.nicNumber ? 'has-error' : ''}`}>
              <label htmlFor="nicNumber">NIC Number *</label>
              <small className="hint">9 digits + V/X or 12 digits (auto-uppercased)</small>
              <input
                id="nicNumber"
                type="text"
                maxLength={12}
                placeholder="e.g. 901234567V or 199012345678"
                value={report.clientInfo.nicNumber}
                onChange={(e) => updateClientInfo('nicNumber', e.target.value.toUpperCase())}
              />
              {currentErrors.nicNumber && <p className="err">{currentErrors.nicNumber}</p>}
            </div>

            <div className={`field ${currentErrors.contactNumber ? 'has-error' : ''}`}>
              <label htmlFor="contactNumber">Contact Number *</label>
              <small className="hint">07XXXXXXXX, 0XXXXXXXXX, or +94XXXXXXXXX</small>
              <input
                id="contactNumber"
                type="tel"
                placeholder="e.g. 0771234567 or +94771234567"
                value={report.clientInfo.contactNumber}
                onChange={(e) => updateClientInfo('contactNumber', e.target.value.trim())}
              />
              {currentErrors.contactNumber && <p className="err">{currentErrors.contactNumber}</p>}
            </div>

            <div className={`field ${currentErrors.email ? 'has-error' : ''}`}>
              <label htmlFor="email">Email Address *</label>
              <input
                id="email"
                type="email"
                placeholder="e.g. secretary@society.org"
                value={report.clientInfo.email}
                onChange={(e) => updateClientInfo('email', e.target.value)}
              />
              {currentErrors.email && <p className="err">{currentErrors.email}</p>}
            </div>

            <div className={`field field-span-2 ${currentErrors.address ? 'has-error' : ''}`}>
              <label htmlFor="address">Address *</label>
              <textarea
                id="address"
                rows={2}
                maxLength={250}
                placeholder="Registered office address (5–250 characters)"
                value={report.clientInfo.address}
                onChange={(e) => updateClientInfo('address', e.target.value)}
              />
              {currentErrors.address && <p className="err">{currentErrors.address}</p>}
            </div>

            <div className={`field ${currentErrors.contactPerson ? 'has-error' : ''}`}>
              <label htmlFor="contactPerson">Contact Person *</label>
              <input
                id="contactPerson"
                type="text"
                maxLength={100}
                placeholder="Full name of authorized society officer"
                value={report.clientInfo.contactPerson}
                onChange={(e) => updateClientInfo('contactPerson', e.target.value)}
              />
              {currentErrors.contactPerson && <p className="err">{currentErrors.contactPerson}</p>}
            </div>

            <div className={`field ${currentErrors.designation ? 'has-error' : ''}`}>
              <label htmlFor="designation">Designation *</label>
              <select
                id="designation"
                value={report.clientInfo.designation}
                onChange={(e) => updateClientInfo('designation', e.target.value)}
              >
                {DESIGNATION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {currentErrors.designation && <p className="err">{currentErrors.designation}</p>}
            </div>
          </div>
        )}

        {/* SECTION 2: AUDIT REQUEST */}
        {activeStep === 1 && (
          <div className="form-grid">
            <div className="field">
              <label htmlFor="requestId">Request ID (Auto-generated)</label>
              <input
                id="requestId"
                type="text"
                className="readonly-input"
                value={report.auditRequest.requestId}
                readOnly
              />
            </div>

            <div className={`field ${currentErrors.auditType ? 'has-error' : ''}`}>
              <label htmlFor="auditType">Audit Type *</label>
              <select
                id="auditType"
                value={report.auditRequest.auditType}
                onChange={(e) => updateAuditRequest('auditType', e.target.value)}
              >
                {AUDIT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {currentErrors.auditType && <p className="err">{currentErrors.auditType}</p>}
            </div>

            <div className={`field ${currentErrors.periodFrom ? 'has-error' : ''}`}>
              <label htmlFor="periodFrom">Audit Period From *</label>
              <input
                id="periodFrom"
                type="date"
                value={report.auditRequest.periodFrom}
                onChange={(e) => updateAuditRequest('periodFrom', e.target.value)}
              />
              {currentErrors.periodFrom && <p className="err">{currentErrors.periodFrom}</p>}
            </div>

            <div className={`field ${currentErrors.periodTo ? 'has-error' : ''}`}>
              <label htmlFor="periodTo">Audit Period To *</label>
              <input
                id="periodTo"
                type="date"
                value={report.auditRequest.periodTo}
                onChange={(e) => updateAuditRequest('periodTo', e.target.value)}
              />
              {currentErrors.periodTo && <p className="err">{currentErrors.periodTo}</p>}
            </div>

            <div className={`field ${currentErrors.financialYear ? 'has-error' : ''}`}>
              <label htmlFor="financialYear">Financial Year *</label>
              <input
                id="financialYear"
                type="text"
                placeholder="e.g. 2024/2025"
                value={report.auditRequest.financialYear}
                onChange={(e) => updateAuditRequest('financialYear', e.target.value)}
              />
              {currentErrors.financialYear && <p className="err">{currentErrors.financialYear}</p>}
            </div>

            <div className={`field field-span-2 ${currentErrors.description ? 'has-error' : ''}`}>
              <label htmlFor="auditDescription">Audit Description *</label>
              <textarea
                id="auditDescription"
                rows={4}
                maxLength={1500}
                placeholder="Describe audit scope, objectives, and key focus areas (10–1500 characters)"
                value={report.auditRequest.description}
                onChange={(e) => updateAuditRequest('description', e.target.value)}
              />
              {currentErrors.description && <p className="err">{currentErrors.description}</p>}
            </div>

            <div className="field-span-2">
              <AttachmentControl
                label="Supporting Documents (Optional — Link / Ref / <= 150 KB File)"
                value={report.auditRequest.supportingDoc}
                onChange={(att) => updateAuditRequest('supportingDoc', att)}
                totalInlineBytes={totalInlineBytes}
                error={currentErrors.supportingDoc || ''}
              />
            </div>
          </div>
        )}

        {/* SECTION 3: AUDIT CHECKLIST */}
        {activeStep === 2 && (
          <div>
            <div className="expense-head">
              <div>
                <h3>Audit Checklist Items</h3>
                <p>Evaluate control areas and document remarks (required when Unsatisfactory or Needs Improvement).</p>
              </div>
              <button type="button" className="btn btn-green btn-sm" onClick={addChecklistRow}>
                <Plus size={15} /> Add Checklist Item
              </button>
            </div>

            {currentErrors._list && <p className="err">{currentErrors._list}</p>}

            {report.checklist.map((row, idx) => {
              const rowErr = currentErrors.rows?.[row.id] || {};
              const remarksRequired =
                row.auditResult === 'Unsatisfactory' || row.auditResult === 'Needs Improvement';

              return (
                <div key={row.id || idx} className="expense-card">
                  <div className="row between">
                    <strong>Checklist Item #{idx + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => removeChecklistRow(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className={`field ${rowErr.auditArea ? 'has-error' : ''}`}>
                      <label>Audit Area *</label>
                      <select
                        value={row.auditArea}
                        onChange={(e) => updateChecklistRow(idx, 'auditArea', e.target.value)}
                      >
                        {CHECKLIST_AREAS.map((area) => (
                          <option key={area} value={area}>
                            {area}
                          </option>
                        ))}
                      </select>
                      {rowErr.auditArea && <p className="err">{rowErr.auditArea}</p>}
                    </div>

                    <div className={`field ${rowErr.auditResult ? 'has-error' : ''}`}>
                      <label>Audit Result *</label>
                      <select
                        value={row.auditResult}
                        onChange={(e) => updateChecklistRow(idx, 'auditResult', e.target.value)}
                      >
                        {CHECKLIST_RESULTS.map((res) => (
                          <option key={res} value={res}>
                            {res}
                          </option>
                        ))}
                      </select>
                      {rowErr.auditResult && <p className="err">{rowErr.auditResult}</p>}
                    </div>

                    <div
                      className={`field field-span-2 ${rowErr.auditQuestion ? 'has-error' : ''}`}
                    >
                      <label>Audit Question *</label>
                      <input
                        type="text"
                        maxLength={400}
                        placeholder="Enter audit verification question (5–400 characters)"
                        value={row.auditQuestion}
                        onChange={(e) => updateChecklistRow(idx, 'auditQuestion', e.target.value)}
                      />
                      {rowErr.auditQuestion && <p className="err">{rowErr.auditQuestion}</p>}
                    </div>

                    <div className={`field field-span-2 ${rowErr.remarks ? 'has-error' : ''}`}>
                      <label>
                        Remarks {remarksRequired ? '* (Required for selected result)' : '(Optional)'}
                      </label>
                      <textarea
                        rows={2}
                        placeholder={
                          remarksRequired
                            ? 'Explain the issue or improvement needed...'
                            : 'Optional auditor verification notes...'
                        }
                        value={row.remarks}
                        onChange={(e) => updateChecklistRow(idx, 'remarks', e.target.value)}
                      />
                      {rowErr.remarks && <p className="err">{rowErr.remarks}</p>}
                    </div>

                    <div className="field-span-2">
                      <AttachmentControl
                        label="Evidence (Optional — Link / Ref / <= 150 KB File)"
                        value={row.evidence}
                        onChange={(att) => updateChecklistRow(idx, 'evidence', att)}
                        totalInlineBytes={totalInlineBytes}
                        error={rowErr.evidence || ''}
                        compact
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SECTION 4: AUDIT OBSERVATIONS */}
        {activeStep === 3 && (
          <div>
            <div className="expense-head">
              <div>
                <h3>Audit Observations</h3>
                <p>Record findings, risk levels, financial impact (LKR), management comments, and recommendations.</p>
              </div>
              <button type="button" className="btn btn-green btn-sm" onClick={addObservationRow}>
                <Plus size={15} /> Add Observation
              </button>
            </div>

            <div className="calc-strip">
              <span>Live Total Financial Impact (Sum of all observations)</span>
              <strong>{formatCurrencyLkr(totalImpact)}</strong>
            </div>

            {currentErrors._list && <p className="err">{currentErrors._list}</p>}

            {report.observations.map((row, idx) => {
              const rowErr = currentErrors.rows?.[row.id] || {};
              return (
                <div key={row.id || idx} className="expense-card">
                  <div className="row between">
                    <strong>Observation #{idx + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => removeObservationRow(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>

                  <div className="form-grid">
                    <div className={`field ${rowErr.title ? 'has-error' : ''}`}>
                      <label>Observation Title *</label>
                      <input
                        type="text"
                        maxLength={150}
                        placeholder="Concise finding title (3–150 characters)"
                        value={row.title}
                        onChange={(e) => updateObservationRow(idx, 'title', e.target.value)}
                      />
                      {rowErr.title && <p className="err">{rowErr.title}</p>}
                    </div>

                    <div className={`field ${rowErr.riskLevel ? 'has-error' : ''}`}>
                      <label>Risk Level *</label>
                      <select
                        value={row.riskLevel}
                        onChange={(e) => updateObservationRow(idx, 'riskLevel', e.target.value)}
                      >
                        {RISK_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                      {rowErr.riskLevel && <p className="err">{rowErr.riskLevel}</p>}
                    </div>

                    <div className={`field ${rowErr.financialImpact ? 'has-error' : ''}`}>
                      <label>Financial Impact (LKR) *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={row.financialImpact}
                        onChange={(e) =>
                          updateObservationRow(idx, 'financialImpact', e.target.value)
                        }
                      />
                      {rowErr.financialImpact && <p className="err">{rowErr.financialImpact}</p>}
                    </div>

                    <div className={`field ${rowErr.managementComment ? 'has-error' : ''}`}>
                      <label>Management Comment *</label>
                      <input
                        type="text"
                        placeholder="Society management response"
                        value={row.managementComment}
                        onChange={(e) =>
                          updateObservationRow(idx, 'managementComment', e.target.value)
                        }
                      />
                      {rowErr.managementComment && (
                        <p className="err">{rowErr.managementComment}</p>
                      )}
                    </div>

                    <div
                      className={`field field-span-2 ${rowErr.description ? 'has-error' : ''}`}
                    >
                      <label>Observation Description *</label>
                      <textarea
                        rows={3}
                        maxLength={1500}
                        placeholder="Detailed audit observation & criteria (10–1500 characters)"
                        value={row.description}
                        onChange={(e) => updateObservationRow(idx, 'description', e.target.value)}
                      />
                      {rowErr.description && <p className="err">{rowErr.description}</p>}
                    </div>

                    <div
                      className={`field field-span-2 ${rowErr.recommendation ? 'has-error' : ''}`}
                    >
                      <label>Recommendation *</label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        placeholder="Corrective action recommended (5–1000 characters)"
                        value={row.recommendation}
                        onChange={(e) =>
                          updateObservationRow(idx, 'recommendation', e.target.value)
                        }
                      />
                      {rowErr.recommendation && <p className="err">{rowErr.recommendation}</p>}
                    </div>

                    <div className="field-span-2">
                      <AttachmentControl
                        label="Evidence (Optional — Link / Ref / <= 150 KB File)"
                        value={row.evidence}
                        onChange={(att) => updateObservationRow(idx, 'evidence', att)}
                        totalInlineBytes={totalInlineBytes}
                        error={rowErr.evidence || ''}
                        compact
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="expense-total">
              <span>Total Observations: {report.observations.length}</span>
              <strong>Total Financial Impact: {formatCurrencyLkr(totalImpact)}</strong>
            </div>
          </div>
        )}

        {/* SECTION 5: RECOMMENDATIONS */}
        {activeStep === 4 && (
          <div>
            <div className="expense-head">
              <div>
                <h3>Recommendations & Action Plan</h3>
                <p>Assign corrective recommendations, responsible officers, and target completion dates.</p>
              </div>
              <button
                type="button"
                className="btn btn-green btn-sm"
                onClick={addRecommendationRow}
              >
                <Plus size={15} /> Add Recommendation
              </button>
            </div>

            {currentErrors._list && <p className="err">{currentErrors._list}</p>}

            {report.recommendations.map((row, idx) => {
              const rowErr = currentErrors.rows?.[row.id] || {};
              return (
                <div key={row.id || idx} className="expense-card">
                  <div className="row between">
                    <strong>Recommendation #{idx + 1}</strong>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => removeRecommendationRow(idx)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>

                  <div className="form-grid">
                    <div
                      className={`field field-span-2 ${rowErr.recommendation ? 'has-error' : ''}`}
                    >
                      <label>Recommendation *</label>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        placeholder="Specific corrective recommendation (5–1000 characters)"
                        value={row.recommendation}
                        onChange={(e) =>
                          updateRecommendationRow(idx, 'recommendation', e.target.value)
                        }
                      />
                      {rowErr.recommendation && <p className="err">{rowErr.recommendation}</p>}
                    </div>

                    <div className={`field ${rowErr.responsiblePerson ? 'has-error' : ''}`}>
                      <label>Responsible Person *</label>
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Officer name"
                        value={row.responsiblePerson}
                        onChange={(e) =>
                          updateRecommendationRow(idx, 'responsiblePerson', e.target.value)
                        }
                      />
                      {rowErr.responsiblePerson && (
                        <p className="err">{rowErr.responsiblePerson}</p>
                      )}
                    </div>

                    <div className={`field ${rowErr.designation ? 'has-error' : ''}`}>
                      <label>Designation *</label>
                      <select
                        value={row.designation}
                        onChange={(e) => updateRecommendationRow(idx, 'designation', e.target.value)}
                      >
                        {DESIGNATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {rowErr.designation && <p className="err">{rowErr.designation}</p>}
                    </div>

                    <div className={`field ${rowErr.targetDate ? 'has-error' : ''}`}>
                      <label>Target Completion Date *</label>
                      {report.auditRequest.periodFrom && (
                        <small className="hint">
                          Must be on or after {report.auditRequest.periodFrom}
                        </small>
                      )}
                      <input
                        type="date"
                        value={row.targetDate}
                        onChange={(e) => updateRecommendationRow(idx, 'targetDate', e.target.value)}
                      />
                      {rowErr.targetDate && <p className="err">{rowErr.targetDate}</p>}
                    </div>

                    <div className={`field ${rowErr.status ? 'has-error' : ''}`}>
                      <label>Status *</label>
                      <select
                        value={row.status}
                        onChange={(e) => updateRecommendationRow(idx, 'status', e.target.value)}
                      >
                        {RECOMMENDATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      {rowErr.status && <p className="err">{rowErr.status}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SECTION 6: FINAL AUDIT REPORT */}
        {activeStep === 5 && (
          <div className="form-grid">
            <div className={`field ${currentErrors.overallOpinion ? 'has-error' : ''}`}>
              <label htmlFor="overallOpinion">Overall Opinion *</label>
              <select
                id="overallOpinion"
                value={report.finalReport.overallOpinion}
                onChange={(e) => updateFinalReport('overallOpinion', e.target.value)}
              >
                {OPINION_OPTIONS.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
              {currentErrors.overallOpinion && <p className="err">{currentErrors.overallOpinion}</p>}
            </div>

            <div className="field">
              <label htmlFor="reportDate">Report Date (Auto-generated)</label>
              <input
                id="reportDate"
                type="date"
                className="readonly-input"
                value={report.finalReport.reportDate}
                readOnly
              />
            </div>

            <div className={`field ${currentErrors.auditorName ? 'has-error' : ''}`}>
              <label htmlFor="auditorName">Auditor Name *</label>
              <input
                id="auditorName"
                type="text"
                maxLength={100}
                placeholder="Lead Auditor full name"
                value={report.finalReport.auditorName}
                onChange={(e) => updateFinalReport('auditorName', e.target.value)}
              />
              {currentErrors.auditorName && <p className="err">{currentErrors.auditorName}</p>}
            </div>

            <div className={`field ${currentErrors.membershipNo ? 'has-error' : ''}`}>
              <label htmlFor="membershipNo">Membership No. *</label>
              <input
                id="membershipNo"
                type="text"
                maxLength={40}
                placeholder="e.g. CA-4921"
                value={report.finalReport.membershipNo}
                onChange={(e) => updateFinalReport('membershipNo', e.target.value)}
              />
              {currentErrors.membershipNo && <p className="err">{currentErrors.membershipNo}</p>}
            </div>

            <div
              className={`field field-span-2 ${currentErrors.basisForOpinion ? 'has-error' : ''}`}
            >
              <label htmlFor="basisForOpinion">Basis for Opinion *</label>
              <textarea
                id="basisForOpinion"
                rows={3}
                maxLength={1500}
                placeholder="Audit standards, evidence, and basis supporting the overall opinion (10–1500 characters)"
                value={report.finalReport.basisForOpinion}
                onChange={(e) => updateFinalReport('basisForOpinion', e.target.value)}
              />
              {currentErrors.basisForOpinion && (
                <p className="err">{currentErrors.basisForOpinion}</p>
              )}
            </div>

            <div className={`field field-span-2 ${currentErrors.auditSummary ? 'has-error' : ''}`}>
              <label htmlFor="auditSummary">Audit Summary *</label>
              <textarea
                id="auditSummary"
                rows={4}
                maxLength={2500}
                placeholder="Executive summary of audit procedures and findings (15–2500 characters)"
                value={report.finalReport.auditSummary}
                onChange={(e) => updateFinalReport('auditSummary', e.target.value)}
              />
              {currentErrors.auditSummary && <p className="err">{currentErrors.auditSummary}</p>}
            </div>

            <div className={`field field-span-2 ${currentErrors.conclusion ? 'has-error' : ''}`}>
              <label htmlFor="conclusion">Conclusion *</label>
              <textarea
                id="conclusion"
                rows={3}
                maxLength={2000}
                placeholder="Overall audit conclusion (10–2000 characters)"
                value={report.finalReport.conclusion}
                onChange={(e) => updateFinalReport('conclusion', e.target.value)}
              />
              {currentErrors.conclusion && <p className="err">{currentErrors.conclusion}</p>}
            </div>

            <div
              className={`field field-span-2 ${currentErrors.auditorComments ? 'has-error' : ''}`}
            >
              <label htmlFor="auditorComments">Auditor Comments *</label>
              <textarea
                id="auditorComments"
                rows={3}
                maxLength={1500}
                placeholder="Additional auditor remarks or follow-up notes (5–1500 characters)"
                value={report.finalReport.auditorComments}
                onChange={(e) => updateFinalReport('auditorComments', e.target.value)}
              />
              {currentErrors.auditorComments && (
                <p className="err">{currentErrors.auditorComments}</p>
              )}
            </div>
          </div>
        )}

        {/* SECTION 7: DOCUMENTS (OPTIONAL — FREE PLAN COMPATIBLE) */}
        {activeStep === 6 && (
          <div>
           
            <div className="quota-bar">
              <div className="row between">
                <small>Inline Firestore Storage Used Across All Sections</small>
                <strong style={{ color: inlineUsagePercent > 90 ? 'var(--bad)' : 'var(--gold)' }}>
                  {formatBytes(totalInlineBytes)} / {formatBytes(MAX_TOTAL_INLINE_BYTES)} (
                  {inlineUsagePercent}%)
                </strong>
              </div>
              <div className="progress">
                <div style={{ width: `${inlineUsagePercent}%` }} />
              </div>
              {currentErrors._total && <p className="err" style={{ marginTop: '.5rem' }}>{currentErrors._total}</p>}
            </div>

            <div className="document-grid">
              {report.documents.map((docItem, idx) => (
                <div key={docItem.categoryKey} className="expense-card" style={{ margin: 0 }}>
                  <div className="row" style={{ marginBottom: '.6rem' }}>
                    <div className="upload-icon">
                      <FileText size={18} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <strong style={{ display: 'block', fontSize: '.9rem' }}>
                        {docItem.categoryTitle}
                      </strong>
                      <small>{docItem.description}</small>
                    </div>
                  </div>
                  <AttachmentControl
                    value={docItem.attachment}
                    onChange={(att) => updateDocumentAttachment(idx, att)}
                    totalInlineBytes={totalInlineBytes}
                    error={currentErrors.rows?.[docItem.categoryKey] || ''}
                    compact
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 8: REVIEW & SUBMIT + PDF */}
        {activeStep === 7 && (
          <div>
            <div className="expense-head" style={{ marginTop: 0 }}>
              <div>
                <h3>Section Validation Checklist (1–7)</h3>
                <p>Click any section badge to review or fix details before saving.</p>
              </div>
              <div className="row" style={{ gap: '.6rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onPreviewPdf(report)}
                >
                  <Eye size={15} /> Preview PDF
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => downloadSarPdf(report)}
                >
                  <Download size={15} /> Download PDF
                </button>
              </div>
            </div>

            <div className="review-badges">
              {SECTIONS.slice(0, 7).map((sec, idx) => {
                const isValid = sectionStatuses[idx].valid;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    className={`review-badge-btn ${isValid ? 'valid' : 'invalid'}`}
                    onClick={() => handleJumpToStep(idx)}
                  >
                    {isValid ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <span>
                      {sec.number}. {sec.sidebarLabel} {isValid ? '✓' : '✗'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Status Selector */}
            <div className="expense-card" style={{ marginBottom: '1.2rem' }}>
              <div className="form-grid" style={{ alignItems: 'center' }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="liveStatusSelector">Report Workflow Status</label>
                  <select
                    id="liveStatusSelector"
                    value={isEditing ? report.status : 'Pending'}
                    disabled={!isEditing}
                    onChange={(e) =>
                      setReport((prev) => ({ ...prev, status: e.target.value }))
                    }
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <small>
                    {isEditing
                      ? 'Workflow progression: Pending → In Progress → Completed / Rejected.'
                      : 'New submissions are automatically saved with "Pending" status. You can advance status after saving.'}
                  </small>
                </div>
              </div>
            </div>

            {/* Full Summary Preview */}
            <div className="report-block">
              <h2>1. Society Information</h2>
              <div className="report-grid">
                <div>
                  <small>Client ID</small>
                  <p>{report.clientInfo.clientId}</p>
                </div>
                <div>
                  <small>Society Name</small>
                  <p>{report.clientInfo.societyName || '-'}</p>
                </div>
                <div>
                  <small>Registration No.</small>
                  <p>{report.clientInfo.registrationNo || '-'}</p>
                </div>
                <div>
                  <small>NIC Number</small>
                  <p>{report.clientInfo.nicNumber || '-'}</p>
                </div>
                <div>
                  <small>Contact Number</small>
                  <p>{report.clientInfo.contactNumber || '-'}</p>
                </div>
                <div>
                  <small>Email Address</small>
                  <p>{report.clientInfo.email || '-'}</p>
                </div>
                <div>
                  <small>Contact Person & Designation</small>
                  <p>
                    {report.clientInfo.contactPerson || '-'} ({report.clientInfo.designation})
                  </p>
                </div>
                <div>
                  <small>Address</small>
                  <p>{report.clientInfo.address || '-'}</p>
                </div>
              </div>
            </div>

            <div className="report-block">
              <h2>2. Audit Request</h2>
              <div className="report-grid">
                <div>
                  <small>Request ID</small>
                  <p>{report.auditRequest.requestId}</p>
                </div>
                <div>
                  <small>Audit Type</small>
                  <p>{report.auditRequest.auditType}</p>
                </div>
                <div>
                  <small>Audit Period</small>
                  <p>
                    {report.auditRequest.periodFrom || '-'} to{' '}
                    {report.auditRequest.periodTo || '-'}
                  </p>
                </div>
                <div>
                  <small>Financial Year</small>
                  <p>{report.auditRequest.financialYear || '-'}</p>
                </div>
                <div>
                  <small>Audit Description</small>
                  <p>{report.auditRequest.description || '-'}</p>
                </div>
                <div>
                  <small>Supporting Document</small>
                  <p>{getAttachmentSummary(report.auditRequest.supportingDoc)}</p>
                </div>
              </div>
            </div>

            <div className="report-block">
              <h2>3. Audit Checklist ({report.checklist.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Area</th>
                      <th>Question</th>
                      <th>Result</th>
                      <th>Remarks / Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.checklist.map((row) => (
                      <tr key={row.id}>
                        <td>{row.auditArea}</td>
                        <td>{row.auditQuestion || '-'}</td>
                        <td>{row.auditResult}</td>
                        <td>
                          {row.remarks || '-'}
                          {hasAttachmentContent(row.evidence) && (
                            <small className="table-sub">
                              {getAttachmentSummary(row.evidence)}
                            </small>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="report-block">
              <h2>
                4. Audit Observations ({report.observations.length}) — Total Impact:{' '}
                {formatCurrencyLkr(totalImpact)}
              </h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title & Description</th>
                      <th>Risk</th>
                      <th>Financial Impact</th>
                      <th>Management Comment & Recommendation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.observations.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.title || '-'}</strong>
                          <small className="table-sub">{row.description || '-'}</small>
                        </td>
                        <td>{row.riskLevel}</td>
                        <td>{formatCurrencyLkr(row.financialImpact)}</td>
                        <td>
                          <small className="table-sub">
                            <strong>Mgmt:</strong> {row.managementComment || '-'}
                          </small>
                          <small className="table-sub">
                            <strong>Rec:</strong> {row.recommendation || '-'}
                          </small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="report-block">
              <h2>5. Recommendations ({report.recommendations.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Recommendation</th>
                      <th>Responsible Officer</th>
                      <th>Target Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.recommendations.map((row) => (
                      <tr key={row.id}>
                        <td>{row.recommendation || '-'}</td>
                        <td>
                          {row.responsiblePerson || '-'} ({row.designation})
                        </td>
                        <td>{row.targetDate || '-'}</td>
                        <td>{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="report-block">
              <h2>6. Final Audit Report</h2>
              <div className="report-grid">
                <div>
                  <small>Overall Opinion</small>
                  <p>{report.finalReport.overallOpinion}</p>
                </div>
                <div>
                  <small>Report Date</small>
                  <p>{report.finalReport.reportDate}</p>
                </div>
                <div>
                  <small>Auditor Name</small>
                  <p>{report.finalReport.auditorName || '-'}</p>
                </div>
                <div>
                  <small>Membership No.</small>
                  <p>{report.finalReport.membershipNo || '-'}</p>
                </div>
                <div>
                  <small>Basis for Opinion</small>
                  <p>{report.finalReport.basisForOpinion || '-'}</p>
                </div>
                <div>
                  <small>Audit Summary</small>
                  <p>{report.finalReport.auditSummary || '-'}</p>
                </div>
                <div>
                  <small>Conclusion</small>
                  <p>{report.finalReport.conclusion || '-'}</p>
                </div>
                <div>
                  <small>Auditor Comments</small>
                  <p>{report.finalReport.auditorComments || '-'}</p>
                </div>
              </div>
            </div>

            <div className="report-block" style={{ borderBottom: 0 }}>
              <h2>7. Attached Documents</h2>
              <div className="report-grid">
                {report.documents.map((docItem) => {
                  const att = docItem.attachment;
                  const attached = hasAttachmentContent(att);
                  return (
                    <div key={docItem.categoryKey}>
                      <small>{docItem.categoryTitle}</small>
                      <p>
                        {attached ? getAttachmentSummary(att) : 'Not attached'}
                        {attached && (att.mode === 'file' || att.mode === 'link') && (
                          <>
                            {' '}
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ marginLeft: 8, padding: '.15rem .5rem' }}
                              onClick={() => openOrDownloadAttachment(att, false)}
                            >
                              View
                            </button>
                          </>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer Form Actions */}
        <div className="form-actions">
          <div>
            {activeStep > 0 && (
              <button type="button" className="btn" onClick={handlePrev}>
                <ArrowLeft size={16} /> Previous
              </button>
            )}
          </div>

          <div className="row">
            {activeStep < SECTIONS.length - 1 ? (
              <button type="button" className="btn btn-gold" onClick={handleNext}>
                Next Section <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-green"
                disabled={saving}
                onClick={handleSubmit}
              >
                {saving ? (
                  <>Saving...</>
                ) : isEditing ? (
                  <>
                    <Save size={16} /> Save Changes
                  </>
                ) : (
                  <>
                    <Check size={16} /> Submit Audit Report
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
