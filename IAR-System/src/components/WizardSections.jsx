import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FolderOpen,
  Plus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AUDIT_OPINIONS,
  AUDIT_TYPES,
  CHECKLIST_RESULTS,
  RECOMMENDATION_STATUSES,
  REQUEST_STATUSES,
  RISK_LEVELS,
  formatLkr,
  normalizeNic,
} from '../utils/validation';
import {
  createEmptyChecklistItem,
  createEmptyFindingItem,
  createEmptyRecommendationItem,
} from '../utils/idGenerator';
import OptionalAttachmentField, {
  MAX_TOTAL_INLINE_BYTES,
  calculateTotalInlineBytes,
  prepareFreePlanAttachment,
} from './OptionalAttachmentField';

const DOCUMENT_CATEGORIES = [
  {
    key: 'Financial & Bank Statements',
    desc: 'Trial balance, general ledger, or monthly bank statements (optional)',
  },
  {
    key: 'Invoices, Vouchers & Receipts',
    desc: 'Payment vouchers, sales/purchase invoices, or petty cash receipts (optional)',
  },
  {
    key: 'Payroll & Statutory Records',
    desc: 'Payroll register, EPF/ETF schedules, or tax compliance records (optional)',
  },
  {
    key: 'Authorization & Audit Working Papers',
    desc: 'Management authorization letter, engagement note, or working papers (optional)',
  },
];

function StatusBadge({ status }) {
  const cls =
    status === 'Completed'
      ? 'ok'
      : status === 'In Progress'
      ? 'cyan'
      : status === 'Rejected'
      ? 'bad'
      : 'warn';
  return <span className={`badge ${cls}`}>{status || 'Pending'}</span>;
}

export default function WizardSections({
  activeStep,
  record,
  isEditing,
  errors,
  onChangeRecord,
  onNext,
  onPrev,
  onGoStep,
  onSubmit,
  onUpdateStatus,
  onPreviewPdf,
  onDownloadPdf,
  saving,
}) {
  const docFileRef = useRef(null);
  const categoryLinkRefs = useRef({});
  const categoryFileRefs = useRef({});
  const [docNote, setDocNote] = useState('');
  const [docErr, setDocErr] = useState('');
  const totalAllInlineBytes = calculateTotalInlineBytes(record);

  const updateClientInfo = (field, value) => {
    onChangeRecord((prev) => ({
      ...prev,
      clientInfo: { ...prev.clientInfo, [field]: value },
    }));
  };

  const updateAuditRequest = (field, value) => {
    onChangeRecord((prev) => ({
      ...prev,
      auditRequest: { ...prev.auditRequest, [field]: value },
    }));
  };

  const handleAddSupportingDocNote = () => {
    setDocErr('');
    const note = docNote.trim();
    if (!note) {
      setDocErr('Enter a document title, reference number, or free cloud link first.');
      return;
    }
    const newDoc = {
      id: `doc_${Date.now()}`,
      note,
      fileName: '',
      fileSize: 0,
      dataUrl: '',
    };
    updateAuditRequest('supportingDocuments', [
      ...(record.auditRequest.supportingDocuments || []),
      newDoc,
    ]);
    setDocNote('');
  };

  const handlePickSupportingFile = async (e) => {
    setDocErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    const docs = record.auditRequest.supportingDocuments || [];

    try {
      const prepared = await prepareFreePlanAttachment(file, totalAllInlineBytes);
      const newDoc = {
        id: `doc_${Date.now()}`,
        note: docNote.trim() || 'Uploaded reference',
        fileName: prepared.fileName,
        fileSize: prepared.fileSize,
        fileType: prepared.fileType,
        dataUrl: prepared.dataUrl,
      };
      updateAuditRequest('supportingDocuments', [...docs, newDoc]);
      setDocNote('');
    } catch (err) {
      setDocErr(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const removeSupportingDoc = (id) => {
    updateAuditRequest(
      'supportingDocuments',
      (record.auditRequest.supportingDocuments || []).filter((d) => d.id !== id)
    );
  };

  // Checklist helpers
  const updateChecklistItem = (index, field, value) => {
    onChangeRecord((prev) => {
      const next = [...prev.auditChecklist];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, auditChecklist: next };
    });
  };

  const addChecklistItem = () => {
    onChangeRecord((prev) => ({
      ...prev,
      auditChecklist: [...prev.auditChecklist, createEmptyChecklistItem()],
    }));
  };

  const removeChecklistItem = (index) => {
    onChangeRecord((prev) => ({
      ...prev,
      auditChecklist:
        prev.auditChecklist.length > 1
          ? prev.auditChecklist.filter((_, i) => i !== index)
          : prev.auditChecklist,
    }));
  };

  // Findings helpers
  const updateFindingItem = (index, field, value) => {
    onChangeRecord((prev) => {
      const next = [...prev.auditFindings];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, auditFindings: next };
    });
  };

  const addFindingItem = () => {
    onChangeRecord((prev) => ({
      ...prev,
      auditFindings: [...prev.auditFindings, createEmptyFindingItem()],
    }));
  };

  const removeFindingItem = (index) => {
    onChangeRecord((prev) => ({
      ...prev,
      auditFindings:
        prev.auditFindings.length > 1
          ? prev.auditFindings.filter((_, i) => i !== index)
          : prev.auditFindings,
    }));
  };

  // Recommendations helpers
  const updateRecommendationItem = (index, field, value) => {
    onChangeRecord((prev) => {
      const next = [...prev.recommendations];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, recommendations: next };
    });
  };

  const addRecommendationItem = () => {
    onChangeRecord((prev) => ({
      ...prev,
      recommendations: [...prev.recommendations, createEmptyRecommendationItem()],
    }));
  };

  const removeRecommendationItem = (index) => {
    onChangeRecord((prev) => ({
      ...prev,
      recommendations:
        prev.recommendations.length > 1
          ? prev.recommendations.filter((_, i) => i !== index)
          : prev.recommendations,
    }));
  };

  const updateFinalReport = (field, value) => {
    onChangeRecord((prev) => ({
      ...prev,
      finalReport: { ...prev.finalReport, [field]: value },
    }));
  };

  const totalFinancialImpact = (record.auditFindings || []).reduce(
    (sum, item) => sum + (Number(item.financialImpactLkr) || 0),
    0
  );

  // Step 1: Client Information
  if (activeStep === 1) {
    const e = errors.clientInfo || {};
    return (
      <div>
        <div className="form-grid">
          <div className="field">
            <label>Auto-Generated Client ID</label>
            <input type="text" value={record.clientId} readOnly />
            <span className="hint">Automatically assigned unique client reference</span>
          </div>

          <div className={`field ${e.clientName ? 'has-error' : ''}`}>
            <label>
              Client Name <span className="req-star">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Kasun Perera"
              value={record.clientInfo.clientName}
              onChange={(ev) => updateClientInfo('clientName', ev.target.value)}
            />
            {e.clientName && <p className="err">{e.clientName}</p>}
          </div>

          <div className={`field ${e.nicNumber ? 'has-error' : ''}`}>
            <label>
              NIC Number <span className="req-star">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., 951234567V or 199512345678"
              maxLength={12}
              value={record.clientInfo.nicNumber}
              onChange={(ev) => updateClientInfo('nicNumber', normalizeNic(ev.target.value))}
            />
            <span className="hint">Sri Lankan NIC: 9 digits + V/X or 12 digits</span>
            {e.nicNumber && <p className="err">{e.nicNumber}</p>}
          </div>

          <div className={`field ${e.contactNumber ? 'has-error' : ''}`}>
            <label>
              Contact Number <span className="req-star">*</span>
            </label>
            <input
              type="tel"
              placeholder="e.g., 0771234567 or +94771234567"
              maxLength={15}
              value={record.clientInfo.contactNumber}
              onChange={(ev) => updateClientInfo('contactNumber', ev.target.value)}
            />
            <span className="hint">Valid 10-digit local (07X / 011) or +94 format</span>
            {e.contactNumber && <p className="err">{e.contactNumber}</p>}
          </div>

          <div className={`field ${e.emailAddress ? 'has-error' : ''}`}>
            <label>
              Email Address <span className="req-star">*</span>
            </label>
            <input
              type="email"
              placeholder="e.g., kasun@company.lk"
              value={record.clientInfo.emailAddress}
              onChange={(ev) => updateClientInfo('emailAddress', ev.target.value)}
            />
            {e.emailAddress && <p className="err">{e.emailAddress}</p>}
          </div>

          <div className={`field full ${e.address ? 'has-error' : ''}`}>
            <label>
              Address <span className="req-star">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Enter full residential or business address"
              value={record.clientInfo.address}
              onChange={(ev) => updateClientInfo('address', ev.target.value)}
            />
            {e.address && <p className="err">{e.address}</p>}
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Audit Request
  if (activeStep === 2) {
    const e = errors.auditRequest || {};
    const docs = record.auditRequest.supportingDocuments || [];

    return (
      <div>
        <div className="form-grid">
          <div className={`field ${e.companyName ? 'has-error' : ''}`}>
            <label>
              Company Name <span className="req-star">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Lanka Premier Holdings (Pvt) Ltd"
              value={record.auditRequest.companyName}
              onChange={(ev) => updateAuditRequest('companyName', ev.target.value)}
            />
            {e.companyName && <p className="err">{e.companyName}</p>}
          </div>

          <div className={`field ${e.registrationNumber ? 'has-error' : ''}`}>
            <label>
              Registration Number <span className="req-star">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., PV 00124578"
              value={record.auditRequest.registrationNumber}
              onChange={(ev) => updateAuditRequest('registrationNumber', ev.target.value)}
            />
            {e.registrationNumber && <p className="err">{e.registrationNumber}</p>}
          </div>

          <div className={`field full ${e.companyAddress ? 'has-error' : ''}`}>
            <label>
              Company Address <span className="req-star">*</span>
            </label>
            <textarea
              rows={2}
              placeholder="Registered business address of the company"
              value={record.auditRequest.companyAddress}
              onChange={(ev) => updateAuditRequest('companyAddress', ev.target.value)}
            />
            {e.companyAddress && <p className="err">{e.companyAddress}</p>}
          </div>

          <div className={`field ${e.auditType ? 'has-error' : ''}`}>
            <label>
              Audit Type <span className="req-star">*</span>
            </label>
            <select
              value={record.auditRequest.auditType}
              onChange={(ev) => updateAuditRequest('auditType', ev.target.value)}
            >
              <option value="">-- Select Audit Type --</option>
              {AUDIT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {e.auditType && <p className="err">{e.auditType}</p>}
          </div>

          <div className="field">
            <label>Request Reference ID</label>
            <input type="text" value={record.requestId} readOnly />
            <span className="hint">Automatically generated unique IAR Request ID</span>
          </div>

          <div className={`field ${e.auditPeriodFrom ? 'has-error' : ''}`}>
            <label>
              Audit Period From <span className="req-star">*</span>
            </label>
            <input
              type="date"
              value={record.auditRequest.auditPeriodFrom}
              onChange={(ev) => updateAuditRequest('auditPeriodFrom', ev.target.value)}
            />
            {e.auditPeriodFrom && <p className="err">{e.auditPeriodFrom}</p>}
          </div>

          <div className={`field ${e.auditPeriodTo ? 'has-error' : ''}`}>
            <label>
              Audit Period To <span className="req-star">*</span>
            </label>
            <input
              type="date"
              min={record.auditRequest.auditPeriodFrom || undefined}
              value={record.auditRequest.auditPeriodTo}
              onChange={(ev) => updateAuditRequest('auditPeriodTo', ev.target.value)}
            />
            {e.auditPeriodTo && <p className="err">{e.auditPeriodTo}</p>}
          </div>

          <div className={`field full ${e.auditDescription ? 'has-error' : ''}`}>
            <label>
              Audit Description <span className="req-star">*</span>
            </label>
            <textarea
              rows={4}
              placeholder="Describe audit scope, objectives, departments, and key areas to verify (minimum 10 characters)"
              value={record.auditRequest.auditDescription}
              onChange={(ev) => updateAuditRequest('auditDescription', ev.target.value)}
            />
            {e.auditDescription && <p className="err">{e.auditDescription}</p>}
          </div>

          <div className="field full">
            <label>Supporting Documents (Optional — Free Plan Compatible)</label>
           
            <div className="row" style={{ gap: '0.6rem', alignItems: 'stretch' }}>
              <input
                type="text"
                style={{ flex: 1 }}
                placeholder="Optional reference note or free cloud URL (https://drive.google.com/...)"
                value={docNote}
                onChange={(ev) => setDocNote(ev.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleAddSupportingDocNote}
              >
                <Plus size={15} /> Add Link / Ref
              </button>
              <input
                ref={docFileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"
                onChange={handlePickSupportingFile}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="btn btn-sm btn-green"
                onClick={() => docFileRef.current?.click()}
              >
                <FilePlus2 size={15} /> Attach File (&le;350KB)
              </button>
            </div>
            {docErr && <p className="err" style={{ marginTop: '0.4rem' }}>{docErr}</p>}

            {docs.length > 0 && (
              <div style={{ marginTop: '0.7rem', display: 'grid', gap: '0.5rem' }}>
                {docs.map((d) => (
                  <div className="upload-card" key={d.id}>
                    <div className="upload-icon">
                      <FileText size={17} />
                    </div>
                    <div>
                      <strong>{d.fileName || d.note}</strong>
                      <small className="muted">
                        {d.fileName
                          ? `${(d.fileSize / 1024).toFixed(1)} KB • ${d.note}`
                          : 'Reference / Cloud Link (Spark Free Plan)'}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => removeSupportingDoc(d.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Audit Checklist
  if (activeStep === 3) {
    const itemErrors = errors.auditChecklist?.items || [];
    const listError = errors.auditChecklist?.listError;

    return (
      <div>
        <div className="section-head-row">
          <div>
            <h3>Audit Checklist Items</h3>
            <p>Evaluate each audit area and control question. Add as many checklist rows as needed.</p>
          </div>
          <button type="button" className="btn btn-sm btn-gold" onClick={addChecklistItem}>
            <Plus size={15} /> Add Checklist Item
          </button>
        </div>

        {listError && <p className="err">{listError}</p>}

        {record.auditChecklist.map((item, idx) => {
          const e = itemErrors[idx] || {};
          return (
            <div className="item-card" key={item.id || idx}>
              <div className="row between">
                <span className="badge gold">Checklist #{idx + 1}</span>
                {record.auditChecklist.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeChecklistItem(idx)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className={`field ${e.auditArea ? 'has-error' : ''}`}>
                  <label>
                    Audit Area <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Petty Cash Reconciliation"
                    value={item.auditArea}
                    onChange={(ev) => updateChecklistItem(idx, 'auditArea', ev.target.value)}
                  />
                  {e.auditArea && <p className="err">{e.auditArea}</p>}
                </div>

                <div className={`field ${e.auditResult ? 'has-error' : ''}`}>
                  <label>
                    Audit Result <span className="req-star">*</span>
                  </label>
                  <select
                    value={item.auditResult}
                    onChange={(ev) => updateChecklistItem(idx, 'auditResult', ev.target.value)}
                  >
                    <option value="">-- Select Result --</option>
                    {CHECKLIST_RESULTS.map((res) => (
                      <option key={res} value={res}>
                        {res}
                      </option>
                    ))}
                  </select>
                  {e.auditResult && <p className="err">{e.auditResult}</p>}
                </div>

                <div className={`field full ${e.auditQuestion ? 'has-error' : ''}`}>
                  <label>
                    Audit Question <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Are monthly bank reconciliations prepared and reviewed by management?"
                    value={item.auditQuestion}
                    onChange={(ev) => updateChecklistItem(idx, 'auditQuestion', ev.target.value)}
                  />
                  {e.auditQuestion && <p className="err">{e.auditQuestion}</p>}
                </div>

                <div className={`field full ${e.remarks ? 'has-error' : ''}`}>
                  <label>
                    Remarks{' '}
                    {(item.auditResult === 'Unsatisfactory' ||
                      item.auditResult === 'Needs Improvement') && (
                      <span className="req-star">*</span>
                    )}
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Observation notes (required for Unsatisfactory or Needs Improvement)"
                    value={item.remarks}
                    onChange={(ev) => updateChecklistItem(idx, 'remarks', ev.target.value)}
                  />
                  {e.remarks && <p className="err">{e.remarks}</p>}
                </div>

                <OptionalAttachmentField
                  label="Evidence (Optional)"
                  value={item.evidence}
                  existingInlineBytes={totalAllInlineBytes}
                  onChange={(val) => updateChecklistItem(idx, 'evidence', val)}
                  error={e.evidence}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Step 4: Audit Findings
  if (activeStep === 4) {
    const itemErrors = errors.auditFindings?.items || [];
    const listError = errors.auditFindings?.listError;

    return (
      <div>
        <div className="section-head-row">
          <div>
            <h3>Audit Findings</h3>
            <p>Record identified audit issues, risk levels, and estimated financial impact in LKR.</p>
          </div>
          <button type="button" className="btn btn-sm btn-gold" onClick={addFindingItem}>
            <Plus size={15} /> Add Finding
          </button>
        </div>

        <div className="calc-strip">
          <span>
            Total Findings Logged: <strong>{record.auditFindings.length}</strong>
          </span>
          <span>
            Total Financial Impact: <strong>{formatLkr(totalFinancialImpact)}</strong>
          </span>
        </div>

        {listError && <p className="err">{listError}</p>}

        {record.auditFindings.map((item, idx) => {
          const e = itemErrors[idx] || {};
          return (
            <div className="item-card" key={item.id || idx}>
              <div className="row between">
                <span className="badge warn">Finding #{idx + 1}</span>
                {record.auditFindings.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeFindingItem(idx)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className={`field ${e.findingTitle ? 'has-error' : ''}`}>
                  <label>
                    Finding Title <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Unreconciled Cash Variance"
                    value={item.findingTitle}
                    onChange={(ev) => updateFindingItem(idx, 'findingTitle', ev.target.value)}
                  />
                  {e.findingTitle && <p className="err">{e.findingTitle}</p>}
                </div>

                <div className={`field ${e.riskLevel ? 'has-error' : ''}`}>
                  <label>
                    Risk Level <span className="req-star">*</span>
                  </label>
                  <select
                    value={item.riskLevel}
                    onChange={(ev) => updateFindingItem(idx, 'riskLevel', ev.target.value)}
                  >
                    <option value="">-- Select Risk Level --</option>
                    {RISK_LEVELS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {e.riskLevel && <p className="err">{e.riskLevel}</p>}
                </div>

                <div className={`field ${e.financialImpactLkr ? 'has-error' : ''}`}>
                  <label>
                    Financial Impact (LKR) <span className="req-star">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g., 125000"
                    value={item.financialImpactLkr}
                    onChange={(ev) => updateFindingItem(idx, 'financialImpactLkr', ev.target.value)}
                  />
                  <span className="hint">Enter 0 if there is no direct monetary impact</span>
                  {e.financialImpactLkr && <p className="err">{e.financialImpactLkr}</p>}
                </div>

                <div className={`field full ${e.findingDescription ? 'has-error' : ''}`}>
                  <label>
                    Finding Description <span className="req-star">*</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Detailed explanation of root cause, condition, and audit impact"
                    value={item.findingDescription}
                    onChange={(ev) => updateFindingItem(idx, 'findingDescription', ev.target.value)}
                  />
                  {e.findingDescription && <p className="err">{e.findingDescription}</p>}
                </div>

                <OptionalAttachmentField
                  label="Evidence (Optional)"
                  value={item.evidence}
                  existingInlineBytes={totalAllInlineBytes}
                  onChange={(val) => updateFindingItem(idx, 'evidence', val)}
                  error={e.evidence}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Step 5: Recommendations
  if (activeStep === 5) {
    const itemErrors = errors.recommendations?.items || [];
    const listError = errors.recommendations?.listError;

    return (
      <div>
        <div className="section-head-row">
          <div>
            <h3>Recommendations &amp; Corrective Actions</h3>
            <p>Assign corrective recommendations, responsible owners, and target completion dates.</p>
          </div>
          <button type="button" className="btn btn-sm btn-gold" onClick={addRecommendationItem}>
            <Plus size={15} /> Add Recommendation
          </button>
        </div>

        {listError && <p className="err">{listError}</p>}

        {record.recommendations.map((item, idx) => {
          const e = itemErrors[idx] || {};
          return (
            <div className="item-card" key={item.id || idx}>
              <div className="row between">
                <span className="badge cyan">Recommendation #{idx + 1}</span>
                {record.recommendations.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => removeRecommendationItem(idx)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className={`field full ${e.recommendation ? 'has-error' : ''}`}>
                  <label>
                    Recommendation <span className="req-star">*</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe recommended corrective action"
                    value={item.recommendation}
                    onChange={(ev) =>
                      updateRecommendationItem(idx, 'recommendation', ev.target.value)
                    }
                  />
                  {e.recommendation && <p className="err">{e.recommendation}</p>}
                </div>

                <div className={`field ${e.responsiblePerson ? 'has-error' : ''}`}>
                  <label>
                    Responsible Person <span className="req-star">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Nimal Silva (Finance Manager)"
                    value={item.responsiblePerson}
                    onChange={(ev) =>
                      updateRecommendationItem(idx, 'responsiblePerson', ev.target.value)
                    }
                  />
                  {e.responsiblePerson && <p className="err">{e.responsiblePerson}</p>}
                </div>

                <div className={`field ${e.targetCompletionDate ? 'has-error' : ''}`}>
                  <label>
                    Target Completion Date <span className="req-star">*</span>
                  </label>
                  <input
                    type="date"
                    min={record.auditRequest.auditPeriodFrom || undefined}
                    value={item.targetCompletionDate}
                    onChange={(ev) =>
                      updateRecommendationItem(idx, 'targetCompletionDate', ev.target.value)
                    }
                  />
                  {e.targetCompletionDate && <p className="err">{e.targetCompletionDate}</p>}
                </div>

                <div className={`field ${e.status ? 'has-error' : ''}`}>
                  <label>
                    Status <span className="req-star">*</span>
                  </label>
                  <select
                    value={item.status}
                    onChange={(ev) => updateRecommendationItem(idx, 'status', ev.target.value)}
                  >
                    {RECOMMENDATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {e.status && <p className="err">{e.status}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Step 6: Final Audit Report
  if (activeStep === 6) {
    const e = errors.finalReport || {};
    return (
      <div>
        <div className="form-grid">
          <div className={`field ${e.overallAuditOpinion ? 'has-error' : ''}`}>
            <label>
              Overall Audit Opinion <span className="req-star">*</span>
            </label>
            <select
              value={record.finalReport.overallAuditOpinion}
              onChange={(ev) => updateFinalReport('overallAuditOpinion', ev.target.value)}
            >
              <option value="">-- Select Overall Opinion --</option>
              {AUDIT_OPINIONS.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
            {e.overallAuditOpinion && <p className="err">{e.overallAuditOpinion}</p>}
          </div>

          <div className="field">
            <label>Report Date (Auto Generated)</label>
            <input type="date" value={record.finalReport.reportDate} readOnly />
            <span className="hint">Automatically generated by system</span>
          </div>

          <div className={`field full ${e.auditSummary ? 'has-error' : ''}`}>
            <label>
              Audit Summary <span className="req-star">*</span>
            </label>
            <textarea
              rows={4}
              placeholder="Executive summary of audit scope, key observations, and control effectiveness (min 15 chars)"
              value={record.finalReport.auditSummary}
              onChange={(ev) => updateFinalReport('auditSummary', ev.target.value)}
            />
            {e.auditSummary && <p className="err">{e.auditSummary}</p>}
          </div>

          <div className={`field full ${e.conclusion ? 'has-error' : ''}`}>
            <label>
              Conclusion <span className="req-star">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Formal audit conclusion based on checklist results and findings"
              value={record.finalReport.conclusion}
              onChange={(ev) => updateFinalReport('conclusion', ev.target.value)}
            />
            {e.conclusion && <p className="err">{e.conclusion}</p>}
          </div>

          <div className={`field full ${e.auditorComments ? 'has-error' : ''}`}>
            <label>
              Auditor Comments <span className="req-star">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Additional notes, management response summary, or follow-up schedule"
              value={record.finalReport.auditorComments}
              onChange={(ev) => updateFinalReport('auditorComments', ev.target.value)}
            />
            {e.auditorComments && <p className="err">{e.auditorComments}</p>}
          </div>
        </div>
      </div>
    );
  }

  // Step 7: Document Submission (Optional, Spark Free Plan Compatible)
  if (activeStep === 7) {
    const docs = record.auditRequest.supportingDocuments || [];

    const handleCategoryFilePick = async (categoryKey, ev) => {
      setDocErr('');
      const file = ev.target.files?.[0];
      if (!file) return;

      try {
        const prepared = await prepareFreePlanAttachment(file, totalAllInlineBytes);
        const newDoc = {
          id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          category: categoryKey,
          note: `${categoryKey} attachment`,
          fileName: prepared.fileName,
          fileSize: prepared.fileSize,
          fileType: prepared.fileType,
          dataUrl: prepared.dataUrl,
        };
        updateAuditRequest('supportingDocuments', [...docs, newDoc]);
      } catch (err) {
        setDocErr(err.message);
      } finally {
        ev.target.value = '';
      }
    };

    const handleCategoryLinkAdd = (categoryKey, inputEl) => {
      setDocErr('');
      const val = (inputEl?.value || '').trim();
      if (!val) {
        setDocErr(`Enter a document reference or free cloud link for "${categoryKey}".`);
        return;
      }
      const newDoc = {
        id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: categoryKey,
        note: val,
        fileName: '',
        fileSize: 0,
        dataUrl: '',
      };
      updateAuditRequest('supportingDocuments', [...docs, newDoc]);
      inputEl.value = '';
    };

    const checklistEvidenceCount = (record.auditChecklist || []).filter(
      (c) => c.evidence?.fileName || c.evidence?.text
    ).length;
    const findingsEvidenceCount = (record.auditFindings || []).filter(
      (f) => f.evidence?.fileName || f.evidence?.text
    ).length;

    return (
      <div>
       

        <div className="calc-strip">
          <span>
            Supporting Documents Submitted: <strong>{docs.length}</strong>
          </span>
          <span>
            Checklist &amp; Finding Evidence Linked:{' '}
            <strong>{checklistEvidenceCount + findingsEvidenceCount}</strong>
          </span>
          <span>
            Total Inline Storage Used:{' '}
            <strong>
              {(totalAllInlineBytes / 1024).toFixed(1)} KB / {(MAX_TOTAL_INLINE_BYTES / 1024).toFixed(0)} KB
            </strong>
          </span>
        </div>

        {docErr && <p className="err" style={{ marginBottom: '0.8rem' }}>{docErr}</p>}

        <div className="document-grid">
          {DOCUMENT_CATEGORIES.map((cat) => {
            const catDocs = docs.filter((d) => d.category === cat.key);
            return (
              <div className="doc-slot-card" key={cat.key}>
                <div className="doc-slot-head">
                  <div>
                    <strong style={{ fontSize: '0.92rem' }}>{cat.key}</strong>
                    <small className="muted" style={{ display: 'block', fontSize: '0.73rem' }}>
                      {cat.desc}
                    </small>
                  </div>
                  <span className={`badge ${catDocs.length ? 'ok' : 'muted'}`}>
                    {catDocs.length ? `${catDocs.length} attached` : 'Optional'}
                  </span>
                </div>

                <div className="row" style={{ gap: '0.5rem' }}>
                  <input
                    ref={(el) => {
                      categoryLinkRefs.current[cat.key] = el;
                    }}
                    type="text"
                    style={{ flex: 1, minHeight: '38px', fontSize: '0.83rem' }}
                    placeholder="Paste Drive/OneDrive link or Doc Ref #"
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      handleCategoryLinkAdd(cat.key, categoryLinkRefs.current[cat.key])
                    }
                  >
                    <Plus size={14} /> Add Ref
                  </button>
                </div>

                <input
                  ref={(el) => {
                    categoryFileRefs.current[cat.key] = el;
                  }}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.doc,.docx,.xls,.xlsx"
                  onChange={(ev) => handleCategoryFilePick(cat.key, ev)}
                  style={{ display: 'none' }}
                />

                <button
                  type="button"
                  className="btn btn-sm btn-green"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => categoryFileRefs.current[cat.key]?.click()}
                >
                  <Upload size={14} /> Upload File (Auto-Compress / &le; 350 KB)
                </button>

                {catDocs.map((d) => (
                  <div className="upload-card" key={d.id} style={{ marginTop: 0 }}>
                    <div className="upload-icon">
                      <FileText size={16} />
                    </div>
                    <div>
                      <strong>{d.fileName || d.note}</strong>
                      <small className="muted">
                        {d.fileName
                          ? `${(d.fileSize / 1024).toFixed(1)} KB`
                          : 'Cloud Link / Reference'}
                      </small>
                    </div>
                    <div className="row" style={{ gap: '0.35rem' }}>
                      {d.dataUrl && (
                        <a
                          className="btn btn-sm"
                          href={d.dataUrl}
                          download={d.fileName || 'document'}
                          title="View / Download file"
                        >
                          <Download size={13} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => removeSupportingDoc(d.id)}
                        title="Remove document"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* Show uncategorized docs added in Step 2 (if any) */}
        {docs.some((d) => !DOCUMENT_CATEGORIES.some((c) => c.key === d.category)) && (
          <div className="item-card">
            <div className="row between">
              <span className="badge cyan">
                <FolderOpen size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                General Supporting Documents (Added in Step 2)
              </span>
            </div>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {docs
                .filter((d) => !DOCUMENT_CATEGORIES.some((c) => c.key === d.category))
                .map((d) => (
                  <div className="upload-card" key={d.id} style={{ marginTop: 0 }}>
                    <div className="upload-icon">
                      <FileText size={16} />
                    </div>
                    <div>
                      <strong>{d.fileName || d.note}</strong>
                      <small className="muted">
                        {d.fileName ? `${(d.fileSize / 1024).toFixed(1)} KB • ${d.note}` : 'Reference / Link'}
                      </small>
                    </div>
                    <div className="row" style={{ gap: '0.35rem' }}>
                      {d.dataUrl && (
                        <a
                          className="btn btn-sm"
                          href={d.dataUrl}
                          download={d.fileName || 'document'}
                        >
                          <Download size={13} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => removeSupportingDoc(d.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Step 8: Review, Submit, Status Management & PDF Export
  const validationChecks = [
    { step: 1, label: 'Client Information', valid: Object.keys(errors.clientInfo || {}).length === 0 },
    { step: 2, label: 'Audit Request', valid: Object.keys(errors.auditRequest || {}).length === 0 },
    { step: 3, label: 'Audit Checklist', valid: Object.keys(errors.auditChecklist || {}).length === 0 },
    { step: 4, label: 'Audit Findings', valid: Object.keys(errors.auditFindings || {}).length === 0 },
    { step: 5, label: 'Recommendations', valid: Object.keys(errors.recommendations || {}).length === 0 },
    { step: 6, label: 'Final Audit Report', valid: Object.keys(errors.finalReport || {}).length === 0 },
  ];

  return (
    <div>
      <div className="row between" style={{ marginBottom: '1rem' }}>
        <div className="row" style={{ gap: '0.6rem' }}>
          {validationChecks.map((vc) => (
            <button
              key={vc.step}
              type="button"
              className={`badge ${vc.valid ? 'ok' : 'bad'}`}
              style={{ cursor: 'pointer', background: 'transparent' }}
              onClick={() => onGoStep(vc.step)}
            >
              {vc.valid ? <CheckCircle2 size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} /> : <AlertTriangle size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
              {vc.step}. {vc.label}
            </button>
          ))}
        </div>

        <div className="row" style={{ gap: '0.6rem' }}>
          <button type="button" className="btn btn-sm" onClick={onPreviewPdf}>
            <Eye size={15} /> PDF Preview
          </button>
          <button type="button" className="btn btn-sm btn-green" onClick={onDownloadPdf}>
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {isEditing && (
        <div className="calc-strip">
          <span>
            Current Request Status: <StatusBadge status={record.status} />
          </span>
          <div className="row" style={{ gap: '0.6rem' }}>
            <label htmlFor="review-status-select" style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
              Update Status:
            </label>
            <select
              id="review-status-select"
              style={{ width: 'auto', minHeight: '36px', padding: '0.35rem 0.75rem' }}
              value={record.status}
              onChange={(ev) => onUpdateStatus(ev.target.value)}
            >
              {REQUEST_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="glass report-paper">
        <div className="report-title">
          <div>
            <span className="eyebrow">Internal Audit &amp; Review Summary</span>
            <h2>{record.auditRequest.companyName || 'Untitled Audit Request'}</h2>
            <p>
              Request ID: <b>{record.requestId}</b> &bull; Client ID: <b>{record.clientId}</b>
            </p>
          </div>
          <StatusBadge status={record.status} />
        </div>

        <div className="report-meta">
          <span>Audit Type: <b>{record.auditRequest.auditType || '-'}</b></span>
          <span>
            Period: <b>{record.auditRequest.auditPeriodFrom || '-'}</b> to{' '}
            <b>{record.auditRequest.auditPeriodTo || '-'}</b>
          </span>
          <span>Report Date: <b>{record.finalReport.reportDate}</b></span>
          <span>Total Financial Impact: <b>{formatLkr(totalFinancialImpact)}</b></span>
        </div>

        <div className="report-block">
          <h3>1. Client Information</h3>
          <div className="report-grid">
            <div><small>Client Name</small><p>{record.clientInfo.clientName || '-'}</p></div>
            <div><small>NIC Number</small><p>{record.clientInfo.nicNumber || '-'}</p></div>
            <div><small>Contact Number</small><p>{record.clientInfo.contactNumber || '-'}</p></div>
            <div><small>Email Address</small><p>{record.clientInfo.emailAddress || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Address</small><p>{record.clientInfo.address || '-'}</p></div>
          </div>
        </div>

        <div className="report-block">
          <h3>2. Audit Request Details</h3>
          <div className="report-grid">
            <div><small>Company Name</small><p>{record.auditRequest.companyName || '-'}</p></div>
            <div><small>Registration Number</small><p>{record.auditRequest.registrationNumber || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Company Address</small><p>{record.auditRequest.companyAddress || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Audit Description</small><p>{record.auditRequest.auditDescription || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}>
              <small>Supporting Documents (Optional)</small>
              <p>
                {(record.auditRequest.supportingDocuments || []).length > 0
                  ? record.auditRequest.supportingDocuments
                      .map((d) => d.fileName || d.note)
                      .join(', ')
                  : 'None provided'}
              </p>
            </div>
          </div>
        </div>

        <div className="report-block">
          <h3>3. Audit Checklist ({record.auditChecklist.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Area</th>
                  <th>Question</th>
                  <th>Result</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {record.auditChecklist.map((c, idx) => (
                  <tr key={c.id || idx}>
                    <td>{c.auditArea || '-'}</td>
                    <td>{c.auditQuestion || '-'}</td>
                    <td>{c.auditResult || '-'}</td>
                    <td>{c.remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="report-block">
          <h3>4. Audit Findings ({record.auditFindings.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Risk</th>
                  <th>Impact (LKR)</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {record.auditFindings.map((f, idx) => (
                  <tr key={f.id || idx}>
                    <td>{f.findingTitle || '-'}</td>
                    <td>{f.riskLevel || '-'}</td>
                    <td>{formatLkr(f.financialImpactLkr)}</td>
                    <td>{f.findingDescription || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="report-block">
          <h3>5. Recommendations ({record.recommendations.length})</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Recommendation</th>
                  <th>Responsible Person</th>
                  <th>Target Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {record.recommendations.map((r, idx) => (
                  <tr key={r.id || idx}>
                    <td>{r.recommendation || '-'}</td>
                    <td>{r.responsiblePerson || '-'}</td>
                    <td>{r.targetCompletionDate || '-'}</td>
                    <td>{r.status || 'Pending'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="report-block">
          <h3>6. Final Audit Report</h3>
          <div className="report-grid">
            <div><small>Overall Audit Opinion</small><p>{record.finalReport.overallAuditOpinion || '-'}</p></div>
            <div><small>Report Date</small><p>{record.finalReport.reportDate || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Audit Summary</small><p>{record.finalReport.auditSummary || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Conclusion</small><p>{record.finalReport.conclusion || '-'}</p></div>
            <div style={{ gridColumn: '1 / -1' }}><small>Auditor Comments</small><p>{record.finalReport.auditorComments || '-'}</p></div>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn" onClick={onPrev}>
          Back to Document Submission
        </button>
        <div className="row">
          <button type="button" className="btn" onClick={onPreviewPdf}>
            <Eye size={16} /> Preview PDF
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={onSubmit}
            disabled={saving}
          >
            <Send size={16} />
            {saving
              ? 'Saving to Firestore...'
              : isEditing
              ? 'Update Audit Record'
              : 'Submit IAR Request (Pending)'}
          </button>
        </div>
      </div>
    </div>
  );
}
