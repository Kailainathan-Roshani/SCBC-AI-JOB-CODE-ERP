import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUSINESS_CATEGORIES } from '../../utils/ssclRules';
import { getQuarterDateRange } from '../../utils/dateUtils';
import { calculateSSCL } from '../../utils/ssclCalculator';
import { formatFileSize, formatLKR } from '../../utils/formatters';
import {
  buildFilingDuplicateKey,
  validateFilingForm,
  validateUploadFile,
} from '../../utils/validators';
import { saveOrSubmitFiling } from '../../services/stfFilingService';
import {
  deleteDocument,
  DOCUMENT_TYPES,
  downloadDocument,
  uploadAndSaveDocument,
} from '../../services/documentService';
import ConfirmDialog from '../../components/ConfirmDialog';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import StatusBadge from '../../components/StatusBadge';

const SECTIONS = [
  { id: 'sec-1', label: '1. Company Details' },
  { id: 'sec-2', label: '2. SSCL Reg.' },
  { id: 'sec-3', label: '3. Tax Period' },
  { id: 'sec-4', label: '4. Turnover' },
  { id: 'sec-5', label: '5. SSCL Calc' },
  { id: 'sec-6', label: '6. IRD Filing' },
  { id: 'sec-7', label: '7. Documents' },
  { id: 'sec-8', label: '8. Remarks' },
];

export default function StfFilingFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const {
    companies,
    filings,
    documents,
    taxRules,
    appSettings,
    addFlash,
  } = useApp();

  const existingFiling = useMemo(
    () => (isEdit ? filings.find((f) => f.id === id) || null : null),
    [isEdit, id, filings]
  );

  const defaultYear = appSettings?.assessmentYears?.[2] || appSettings?.assessmentYears?.[0] || '2025/2026';
  const initialRange = getQuarterDateRange(defaultYear, 'Q1', appSettings?.quarterMapping);

  const [form, setForm] = useState({
    companyId: '',
    companyName: '',
    tinNumber: '',
    brNumber: '',
    companyType: 'Private Limited',
    businessAddress: '',
    phoneNumber: '',
    emailId: '',
    contactPersonName: '',
    ssclRegistered: 'Yes',
    ssclRegistrationNumber: '',
    ssclRegistrationDate: '',
    vatRegistered: 'No',
    vatNumber: '',
    assessmentYear: defaultYear,
    quarter: 'Q1',
    quarterStartDate: initialRange.startDate,
    quarterEndDate: initialRange.endDate,
    filingType: 'Quarterly',
    totalTurnover: '',
    exemptTurnover: '0',
    exemptReason: '',
    taxableCategory: 'OTHER_SERVICES',
    financialValueAddition: '0',
    turnoverAdjustment: '0',
    categoryBreakdown: [],
    salesSummaryReference: '',
    alreadyPaid: '0',
    penaltyInterest: '0',
    filingDate: '',
    irdAcknowledgementNumber: '',
    filingStatus: 'Draft',
    paymentDate: '',
    paymentReferenceNumber: '',
    remarkCategory: 'General',
    remarks: '',
  });

  const [errors, setErrors] = useState({});
  const [activeSection, setActiveSection] = useState('sec-1');
  const [localAttachedDocIds, setLocalAttachedDocIds] = useState([]);
  const [uploadDocType, setUploadDocType] = useState(DOCUMENT_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteDocTarget, setDeleteDocTarget] = useState(null);

  const [submitting, setSaving] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [calcHighlighted, setCalcHighlighted] = useState(false);

  // Load existing filing when editing
  useEffect(() => {
    if (existingFiling) {
      setForm((prev) => ({
        ...prev,
        ...existingFiling,
        totalTurnover: String(existingFiling.totalTurnover ?? ''),
        exemptTurnover: String(existingFiling.exemptTurnover ?? '0'),
        turnoverAdjustment: String(existingFiling.turnoverAdjustment ?? '0'),
        financialValueAddition: String(existingFiling.financialValueAddition ?? '0'),
        alreadyPaid: String(existingFiling.alreadyPaid ?? '0'),
        penaltyInterest: String(existingFiling.penaltyInterest ?? '0'),
        categoryBreakdown: existingFiling.categoryBreakdown || [],
      }));
      setLocalAttachedDocIds(existingFiling.documentIds || []);
    }
  }, [existingFiling]);

  // Attached documents resolved from live repository
  const attachedDocs = useMemo(() => {
    const idSet = new Set(localAttachedDocIds);
    return documents.filter(
      (d) => (isEdit && d.relatedFilingId === id) || idSet.has(d.id)
    );
  }, [documents, localAttachedDocIds, isEdit, id]);

  // Live centralized SSCL calculation
  const calc = useMemo(
    () =>
      calculateSSCL({
        totalTurnover: form.totalTurnover,
        exemptTurnover: form.exemptTurnover,
        turnoverAdjustment: form.turnoverAdjustment,
        taxableCategory: form.taxableCategory,
        financialValueAddition: form.financialValueAddition,
        categoryBreakdown: form.categoryBreakdown,
        alreadyPaid: form.alreadyPaid,
        penaltyInterest: form.penaltyInterest,
        isSsclRegistered: form.ssclRegistered,
        quarterStartDate: form.quarterStartDate,
        quarterEndDate: form.quarterEndDate,
        taxRules,
        ruleVersion: appSettings?.ruleVersion || 1,
      }),
    [form, taxRules, appSettings?.ruleVersion]
  );

  // Live duplicate filing check
  const duplicateConflict = useMemo(() => {
    if (!form.tinNumber || !form.assessmentYear || !form.quarter) return null;
    const key = buildFilingDuplicateKey(form.tinNumber, form.assessmentYear, form.quarter);
    return filings.find((f) => f.duplicateKey === key && f.id !== existingFiling?.id) || null;
  }, [filings, form.tinNumber, form.assessmentYear, form.quarter, existingFiling?.id]);

  // Progress bar percentage
  const completionPct = useMemo(() => {
    let score = 0;
    if (form.companyName && form.tinNumber) score += 20;
    if (form.ssclRegistered === 'No' || form.ssclRegistrationNumber) score += 10;
    if (form.assessmentYear && form.quarter && form.quarterStartDate && form.quarterEndDate) score += 15;
    if (form.totalTurnover !== '') score += 20;
    if (calc.isValid) score += 15;
    if (attachedDocs.length > 0) score += 10;
    if (form.irdAcknowledgementNumber || form.filingStatus !== 'Draft') score += 10;
    return Math.min(100, score);
  }, [form, calc.isValid, attachedDocs.length]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleSelectCompany(companyId) {
    if (!companyId) {
      updateField('companyId', '');
      return;
    }
    const cmp = companies.find((c) => c.id === companyId);
    if (!cmp) return;
    setForm((prev) => ({
      ...prev,
      companyId: cmp.id,
      companyName: cmp.companyName || '',
      tinNumber: cmp.tinNumber || '',
      brNumber: cmp.brNumber || '',
      companyType: cmp.companyType || 'Private Limited',
      businessAddress: cmp.businessAddress || '',
      phoneNumber: cmp.phoneNumber || '',
      emailId: cmp.emailId || '',
      contactPersonName: cmp.contactPersonName || '',
      ssclRegistered: cmp.ssclRegistered || 'Yes',
      ssclRegistrationNumber: cmp.ssclRegistrationNumber || '',
      ssclRegistrationDate: cmp.ssclRegistrationDate || '',
      vatRegistered: cmp.vatRegistered || 'No',
      vatNumber: cmp.vatNumber || '',
    }));
    setErrors({});
  }

  function handlePeriodChange(nextYear, nextQuarter) {
    const range = getQuarterDateRange(nextYear, nextQuarter, appSettings?.quarterMapping);
    setForm((prev) => ({
      ...prev,
      assessmentYear: nextYear,
      quarter: nextQuarter,
      quarterStartDate: range.startDate,
      quarterEndDate: range.endDate,
    }));
  }

  function addBreakdownLine() {
    setForm((prev) => ({
      ...prev,
      categoryBreakdown: [
        ...(prev.categoryBreakdown || []),
        { category: 'IMPORTATION', amount: '', exemptAmount: '0', valueAddition: '0' },
      ],
    }));
  }

  function updateBreakdownLine(idx, field, value) {
    setForm((prev) => {
      const next = [...(prev.categoryBreakdown || [])];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, categoryBreakdown: next };
    });
  }

  function removeBreakdownLine(idx) {
    setForm((prev) => ({
      ...prev,
      categoryBreakdown: (prev.categoryBreakdown || []).filter((_, i) => i !== idx),
    }));
  }

  async function handleUploadDocument(overrideType) {
    if (!selectedFile) {
      addFlash('Please choose a file (PDF, JPG, JPEG, PNG) first.', 'error');
      return;
    }
    const fileErr = validateUploadFile(selectedFile, appSettings);
    if (fileErr) {
      addFlash(fileErr, 'error');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const savedDoc = await uploadAndSaveDocument({
        file: selectedFile,
        documentType: overrideType || uploadDocType,
        companyName: form.companyName,
        tinNumber: form.tinNumber,
        relatedFilingId: isEdit ? id : '',
        onProgress: setUploadProgress,
      });
      setLocalAttachedDocIds((prev) => Array.from(new Set([...prev, savedDoc.id])));
      setSelectedFile(null);
      setUploadProgress(0);
      addFlash(
        savedDoc.isLocalFallback
          ? `Document "${savedDoc.fileName}" saved to Local IndexedDB Fallback (not Firebase Storage).`
          : `Document "${savedDoc.fileName}" uploaded to Firebase Storage.`,
        'success'
      );
    } catch (err) {
      addFlash(err?.message || 'Document upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmDeleteDoc() {
    if (!deleteDocTarget) return;
    try {
      await deleteDocument(deleteDocTarget);
      setLocalAttachedDocIds((prev) => prev.filter((dId) => dId !== deleteDocTarget.id));
      addFlash(`Removed document "${deleteDocTarget.fileName}".`, 'info');
      setDeleteDocTarget(null);
    } catch (err) {
      addFlash(err?.message || 'Failed to delete document.', 'error');
    }
  }

  function handleCalculateOnly() {
    if (!calc.isValid) {
      addFlash(calc.errors.join(' '), 'error');
      return;
    }
    setCalcHighlighted(true);
    document.getElementById('sec-5')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    addFlash(
      `SSCL calculated: Liable Turnover ${formatLKR(calc.liableTurnover)} • Gross SSCL ${formatLKR(calc.grossSsclPayable)}. (Not yet saved)`,
      'info'
    );
    setTimeout(() => setCalcHighlighted(false), 2500);
  }

  async function executeSave(mode) {
    if (duplicateConflict) {
      addFlash(
        `Duplicate filing prevented for TIN ${form.tinNumber} (${form.quarter} ${form.assessmentYear}).`,
        'error'
      );
      return;
    }

    const validation = validateFilingForm(form, {
      mode,
      appSettings,
      documents: attachedDocs,
    });

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      const firstMsg = validation._documents || 'Please resolve the highlighted form validation errors.';
      addFlash(firstMsg, 'error');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveOrSubmitFiling({
        formData: form,
        mode,
        existingFiling,
        taxRules,
        appSettings,
        attachedDocuments: attachedDocs,
      });

      if (mode === 'submit') {
        addFlash('STF Filing Successfully Submitted', 'success');
      } else {
        addFlash('STF Filing Successfully Saved', 'success');
      }
      setConfirmSubmitOpen(false);
      navigate(mode === 'submit' ? '/filings/filed' : `/filings/edit/${saved.id}`);
    } catch (err) {
      addFlash(err?.message || 'Unable to save STF filing.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const stages = ['Draft', 'Pending Documents', 'Filed', 'Paid'];
  const currentStageIdx = stages.indexOf(form.filingStatus);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">STF – Social Security Contribution Levy • Job Code No. 20</span>
          <h1>{isEdit ? 'Edit STF Filing' : 'New STF Filing'}</h1>
          <p style={{ marginBottom: 0 }}>
            Complete all sections to record quarterly turnover, calculate statutory SSCL, upload
            documents, and track IRD submission.
          </p>
        </div>
        <Link to="/filings" className="btn">
          <ArrowLeft size={15} /> All STF Filings
        </Link>
      </div>

      {duplicateConflict && (
        <div className="notice error">
          <AlertTriangle size={18} style={{ flex: 'none', marginTop: 2 }} />
          <div>
            <strong>Duplicate Period Detected:</strong> A filing already exists for TIN{' '}
            <span className="mono">{form.tinNumber}</span> in{' '}
            <strong>
              {form.quarter} {form.assessmentYear}
            </strong>{' '}
            ({duplicateConflict.companyName}).{' '}
            <Link to={`/filings/edit/${duplicateConflict.id}`}>Open existing filing</Link> instead
            of creating a duplicate.
          </div>
        </div>
      )}

      {/* Progress Indicator */}
      <div className="glass" style={{ marginBottom: '1.1rem', padding: '1rem 1.2rem' }}>
        <div className="row between" style={{ marginBottom: '.55rem' }}>
          <strong style={{ fontSize: '.88rem' }}>Form Completion Progress</strong>
          <small>{completionPct}% completed</small>
        </div>
        <div className="progress">
          <div style={{ width: `${completionPct}%` }} />
        </div>
        <div className="steps" style={{ marginBottom: 0 }}>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={activeSection === s.id ? 'active' : ''}
              onClick={() => {
                setActiveSection(s.id);
                document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1 – COMPANY DETAILS */}
      <section id="sec-1" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 1 – Company Details</h3>
          {form.companyId && (
            <Link to={`/companies/edit/${form.companyId}`} className="btn btn-sm">
              <ExternalLink size={13} /> Edit Master Company
            </Link>
          )}
        </div>

        <div className="field">
          <label>Select Registered Company (Auto-fills verified master details)</label>
          <select
            value={form.companyId}
            onChange={(e) => handleSelectCompany(e.target.value)}
          >
            <option value="">-- Select existing registered company or enter details manually --</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName} (TIN: {c.tinNumber})
              </option>
            ))}
          </select>
        </div>

        <div className="grid g2">
          <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
            <label>Company Name *</label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="Registered company name"
            />
            {errors.companyName && <p className="err">{errors.companyName}</p>}
          </div>

          <div className={`field ${errors.tinNumber ? 'has-error' : ''}`}>
            <label>TIN Number *</label>
            <input
              type="text"
              value={form.tinNumber}
              onChange={(e) => updateField('tinNumber', e.target.value)}
              placeholder="9-digit TIN"
            />
            {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
          </div>

          <div className={`field ${errors.brNumber ? 'has-error' : ''}`}>
            <label>BR Number *</label>
            <input
              type="text"
              value={form.brNumber}
              onChange={(e) => updateField('brNumber', e.target.value)}
              placeholder="Business Registration Number"
            />
            {errors.brNumber && <p className="err">{errors.brNumber}</p>}
          </div>

          <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
            <label>Company Type *</label>
            <select
              value={form.companyType}
              onChange={(e) => updateField('companyType', e.target.value)}
            >
              <option value="Private Limited">Private Limited</option>
              <option value="Partnership">Partnership</option>
              <option value="Sole Proprietor">Sole Proprietor</option>
              <option value="Other">Other</option>
            </select>
            {errors.companyType && <p className="err">{errors.companyType}</p>}
          </div>
        </div>

        <div className={`field ${errors.businessAddress ? 'has-error' : ''}`}>
          <label>Business Address *</label>
          <input
            type="text"
            value={form.businessAddress}
            onChange={(e) => updateField('businessAddress', e.target.value)}
          />
          {errors.businessAddress && <p className="err">{errors.businessAddress}</p>}
        </div>

        <div className="grid g3">
          <div className={`field ${errors.phoneNumber ? 'has-error' : ''}`}>
            <label>Phone Number *</label>
            <input
              type="tel"
              value={form.phoneNumber}
              onChange={(e) => updateField('phoneNumber', e.target.value)}
              placeholder="10 digits"
            />
            {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
          </div>

          <div className={`field ${errors.emailId ? 'has-error' : ''}`}>
            <label>Email ID *</label>
            <input
              type="email"
              value={form.emailId}
              onChange={(e) => updateField('emailId', e.target.value)}
            />
            {errors.emailId && <p className="err">{errors.emailId}</p>}
          </div>

          <div className={`field ${errors.contactPersonName ? 'has-error' : ''}`}>
            <label>Contact Person Name *</label>
            <input
              type="text"
              value={form.contactPersonName}
              onChange={(e) => updateField('contactPersonName', e.target.value)}
            />
            {errors.contactPersonName && <p className="err">{errors.contactPersonName}</p>}
          </div>
        </div>
      </section>

      {/* SECTION 2 – SSCL REGISTRATION DETAILS */}
      <section id="sec-2" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 2 – SSCL Registration Details</h3>
        </div>
        <div className="grid g3">
          <div className="field">
            <label>SSCL Registered? *</label>
            <select
              value={form.ssclRegistered}
              onChange={(e) => updateField('ssclRegistered', e.target.value)}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className={`field ${errors.ssclRegistrationNumber ? 'has-error' : ''}`}>
            <label>
              SSCL Registration Number {form.ssclRegistered === 'Yes' ? '*' : ''}
            </label>
            <input
              type="text"
              disabled={form.ssclRegistered !== 'Yes'}
              value={form.ssclRegistrationNumber}
              onChange={(e) => updateField('ssclRegistrationNumber', e.target.value)}
            />
            {errors.ssclRegistrationNumber && (
              <p className="err">{errors.ssclRegistrationNumber}</p>
            )}
          </div>

          <div className="field">
            <label>Date of SSCL Registration</label>
            <input
              type="date"
              disabled={form.ssclRegistered !== 'Yes'}
              value={form.ssclRegistrationDate}
              onChange={(e) => updateField('ssclRegistrationDate', e.target.value)}
            />
          </div>

          <div className="field">
            <label>VAT Registered? *</label>
            <select
              value={form.vatRegistered}
              onChange={(e) => updateField('vatRegistered', e.target.value)}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className={`field ${errors.vatNumber ? 'has-error' : ''}`}>
            <label>VAT Number {form.vatRegistered === 'Yes' ? '*' : ''}</label>
            <input
              type="text"
              disabled={form.vatRegistered !== 'Yes'}
              value={form.vatNumber}
              onChange={(e) => updateField('vatNumber', e.target.value)}
            />
            {errors.vatNumber && <p className="err">{errors.vatNumber}</p>}
          </div>
        </div>
      </section>

      {/* SECTION 3 – TAX PERIOD DETAILS */}
      <section id="sec-3" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 3 – Tax Period Details</h3>
          <small>
            Calendar Mode:{' '}
            {appSettings?.quarterMapping?.calendarMode === 'CALENDAR_YEAR_JAN_DEC'
              ? 'Calendar Year (Jan–Dec)'
              : 'Sri Lankan Tax Year (Apr–Mar)'}
          </small>
        </div>

        <div className="grid g4">
          <div className={`field ${errors.assessmentYear ? 'has-error' : ''}`}>
            <label>Year of Assessment *</label>
            <select
              value={form.assessmentYear}
              onChange={(e) => handlePeriodChange(e.target.value, form.quarter)}
            >
              {(appSettings?.assessmentYears || []).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            {errors.assessmentYear && <p className="err">{errors.assessmentYear}</p>}
          </div>

          <div className={`field ${errors.quarter ? 'has-error' : ''}`}>
            <label>Quarter *</label>
            <select
              value={form.quarter}
              onChange={(e) => handlePeriodChange(form.assessmentYear, e.target.value)}
            >
              {Object.entries(appSettings?.quarterMapping?.quarters || {}).map(([qKey, qInfo]) => (
                <option key={qKey} value={qKey}>
                  {qInfo.label || qKey}
                </option>
              ))}
            </select>
            {errors.quarter && <p className="err">{errors.quarter}</p>}
          </div>

          <div className="field">
            <label>Quarter Start Date *</label>
            <input
              type="date"
              value={form.quarterStartDate}
              onChange={(e) => updateField('quarterStartDate', e.target.value)}
            />
          </div>

          <div className={`field ${errors.quarterEndDate ? 'has-error' : ''}`}>
            <label>Quarter End Date *</label>
            <input
              type="date"
              value={form.quarterEndDate}
              onChange={(e) => updateField('quarterEndDate', e.target.value)}
            />
            {errors.quarterEndDate && <p className="err">{errors.quarterEndDate}</p>}
          </div>
        </div>

        <div className="grid g3">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Filing Type</label>
            <input type="text" readOnly value={form.filingType} />
          </div>
        </div>
      </section>

      {/* SECTION 4 – TURNOVER DETAILS */}
      <section id="sec-4" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 4 – Turnover Details</h3>
          <button type="button" className="btn btn-sm" onClick={addBreakdownLine}>
            <Plus size={13} /> Add Category Breakdown Line
          </button>
        </div>

        <div className="grid g3">
          <div className={`field ${errors.totalTurnover ? 'has-error' : ''}`}>
            <label>Total Turnover for Quarter (LKR) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.totalTurnover}
              onChange={(e) => updateField('totalTurnover', e.target.value)}
              placeholder="0.00"
            />
            {errors.totalTurnover && <p className="err">{errors.totalTurnover}</p>}
          </div>

          <div className={`field ${errors.exemptTurnover ? 'has-error' : ''}`}>
            <label>Exempt Turnover (LKR)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.exemptTurnover}
              onChange={(e) => updateField('exemptTurnover', e.target.value)}
            />
            {errors.exemptTurnover && <p className="err">{errors.exemptTurnover}</p>}
          </div>

          <div className="field">
            <label>Exempt Turnover Category / Basis</label>
            <select
              value={form.exemptReason}
              onChange={(e) => updateField('exemptReason', e.target.value)}
            >
              <option value="">-- Select exemption basis (if applicable) --</option>
              {(appSettings?.exemptCategories || []).map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <div className={`field ${errors.taxableCategory ? 'has-error' : ''}`}>
            <label>Primary Taxable Activity Category *</label>
            <select
              value={form.taxableCategory}
              onChange={(e) => updateField('taxableCategory', e.target.value)}
            >
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.defaultLiablePct}%)
                </option>
              ))}
            </select>
            {errors.taxableCategory && <p className="err">{errors.taxableCategory}</p>}
          </div>

          <div className={`field ${errors.turnoverAdjustment ? 'has-error' : ''}`}>
            <label>Turnover Adjustment / Exclusions (LKR)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.turnoverAdjustment}
              onChange={(e) => updateField('turnoverAdjustment', e.target.value)}
            />
            {errors.turnoverAdjustment && <p className="err">{errors.turnoverAdjustment}</p>}
          </div>

          <div className="field">
            <label>Liable Turnover (Auto-Calculated, LKR)</label>
            <input type="text" readOnly value={formatLKR(calc.liableTurnover)} />
          </div>
        </div>

        {form.taxableCategory === 'FINANCIAL_SERVICES' && (
          <div className="field">
            <label>Financial Services Statutory Value Addition Base (LKR)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.financialValueAddition}
              onChange={(e) => updateField('financialValueAddition', e.target.value)}
            />
          </div>
        )}

        {(form.categoryBreakdown || []).length > 0 && (
          <div
            className="glass"
            style={{ padding: '1rem', marginBottom: '1rem', background: 'rgba(15,23,42,.55)' }}
          >
            <div className="row between" style={{ marginBottom: '.6rem' }}>
              <strong>Mixed Business Category Turnover Breakdown</strong>
              <small>Overrides single-category liable % when amounts are entered</small>
            </div>
            {form.categoryBreakdown.map((line, idx) => (
              <div key={idx} className="grid g4" style={{ alignItems: 'end', marginBottom: '.6rem' }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Category</label>
                  <select
                    value={line.category}
                    onChange={(e) => updateBreakdownLine(idx, 'category', e.target.value)}
                  >
                    {BUSINESS_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.shortLabel} ({c.defaultLiablePct}%)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Turnover (LKR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.amount}
                    onChange={(e) => updateBreakdownLine(idx, 'amount', e.target.value)}
                  />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Exempt (LKR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.exemptAmount}
                    onChange={(e) => updateBreakdownLine(idx, 'exemptAmount', e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => removeBreakdownLine(idx)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Turnover Proof – Sales Summary Reference</label>
          <input
            type="text"
            value={form.salesSummaryReference}
            onChange={(e) => updateField('salesSummaryReference', e.target.value)}
            placeholder="e.g. Q1 GL Sales Schedule #SS-2026-01 (upload supporting file in Section 7)"
          />
        </div>
      </section>

      {/* SECTION 5 – SSCL CALCULATION */}
      <section id="sec-5" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 5 – SSCL Calculation (Statutory Auto-Calculation)</h3>
          <span className="badge gold">Rule Version v{appSettings?.ruleVersion || 1}</span>
        </div>

        {calc.warnings.map((w, i) => (
          <div key={i} className="notice" style={{ marginBottom: '.75rem' }}>
            <AlertTriangle size={17} style={{ flex: 'none', marginTop: 2 }} />
            <div>{w}</div>
          </div>
        ))}

        <div className="grid g2">
          <div>
            <div className="grid g2">
              <div className={`field ${errors.alreadyPaid ? 'has-error' : ''}`}>
                <label>SSCL Already Paid / Credits (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.alreadyPaid}
                  onChange={(e) => updateField('alreadyPaid', e.target.value)}
                />
                {errors.alreadyPaid && <p className="err">{errors.alreadyPaid}</p>}
              </div>

              <div className={`field ${errors.penaltyInterest ? 'has-error' : ''}`}>
                <label>Penalty / Interest, if applicable (LKR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.penaltyInterest}
                  onChange={(e) => updateField('penaltyInterest', e.target.value)}
                />
                {errors.penaltyInterest && <p className="err">{errors.penaltyInterest}</p>}
              </div>
            </div>

            <div className="glass" style={{ padding: '1rem', background: 'rgba(15,23,42,.55)' }}>
              <strong style={{ fontSize: '.86rem' }}>
                Effective Registration Threshold Assessment
              </strong>
              <div style={{ fontSize: '.84rem', marginTop: '.35rem', color: 'var(--cyan)' }}>
                {calc.thresholdAssessment.statusLabel}
              </div>
              <small style={{ display: 'block', marginTop: '.3rem' }}>
                Applicable Rule: {calc.thresholdAssessment.ruleName} (
                {formatLKR(calc.thresholdAssessment.quarterlyThreshold)} / quarter or{' '}
                {formatLKR(calc.thresholdAssessment.annualThreshold)} / 4 consecutive quarters)
              </small>
            </div>
          </div>

          <div
            className="calc-panel"
            style={{
              boxShadow: calcHighlighted ? '0 0 0 2px var(--gold)' : undefined,
            }}
          >
            <div className="calc-line">
              <span className="muted">Total Turnover</span>
              <span>{formatLKR(calc.totalTurnover)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Exempt Turnover + Adjustments</span>
              <span>{formatLKR(calc.exemptTurnover + calc.turnoverAdjustment)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Applicable Liable Turnover %</span>
              <strong>{calc.applicableLiablePercentage}%</strong>
            </div>
            <div className="calc-line">
              <span className="muted">Liable Turnover</span>
              <strong>{formatLKR(calc.liableTurnover)}</strong>
            </div>
            <div className="calc-line">
              <span className="muted">SSCL Rate</span>
              <strong>{calc.ssclRate}%</strong>
            </div>
            <div className="calc-line">
              <span className="muted">Gross SSCL Payable (Read-only)</span>
              <strong style={{ color: 'var(--emerald)' }}>
                {formatLKR(calc.grossSsclPayable)}
              </strong>
            </div>
            <div className="calc-line">
              <span className="muted">SSCL Already Paid</span>
              <span>{formatLKR(calc.alreadyPaid)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Balance SSCL to Pay</span>
              <span>{formatLKR(calc.balanceSsclToPay)}</span>
            </div>
            <div className="calc-line">
              <span className="muted">Penalty / Interest</span>
              <span>{formatLKR(calc.penaltyInterest)}</span>
            </div>
            <div className="calc-line total">
              <span>Total Amount Due</span>
              <span>{formatLKR(calc.totalAmountDue)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 – IRD FILING DETAILS */}
      <section id="sec-6" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 6 – IRD Filing & Payment Details</h3>
          <StatusBadge status={form.filingStatus} />
        </div>

        <div className="stages">
          {stages.map((st, idx) => (
            <div
              key={st}
              className={`stage ${
                idx < currentStageIdx ? 'done' : idx === currentStageIdx ? 'current' : ''
              }`}
            >
              {st}
            </div>
          ))}
        </div>

        <div className="grid g3">
          <div className={`field ${errors.filingDate ? 'has-error' : ''}`}>
            <label>Filing Date</label>
            <input
              type="date"
              value={form.filingDate}
              onChange={(e) => updateField('filingDate', e.target.value)}
            />
            {errors.filingDate && <p className="err">{errors.filingDate}</p>}
          </div>

          <div className={`field ${errors.irdAcknowledgementNumber ? 'has-error' : ''}`}>
            <label>IRD Acknowledgement Number</label>
            <input
              type="text"
              value={form.irdAcknowledgementNumber}
              onChange={(e) => updateField('irdAcknowledgementNumber', e.target.value)}
              placeholder="RAMIS / IRD Ack. No."
            />
            {errors.irdAcknowledgementNumber && (
              <p className="err">{errors.irdAcknowledgementNumber}</p>
            )}
          </div>

          <div className="field">
            <label>Filing Status</label>
            <select
              value={form.filingStatus}
              onChange={(e) => updateField('filingStatus', e.target.value)}
            >
              <option value="Draft">Draft</option>
              <option value="Pending Documents">Pending Documents</option>
              <option value="Filed">Filed</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div className="field">
            <label>Payment Date</label>
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => updateField('paymentDate', e.target.value)}
            />
          </div>

          <div className={`field ${errors.paymentReferenceNumber ? 'has-error' : ''}`}>
            <label>Payment Reference Number</label>
            <input
              type="text"
              value={form.paymentReferenceNumber}
              onChange={(e) => updateField('paymentReferenceNumber', e.target.value)}
              placeholder="Bank / IRD Payment Slip Ref."
            />
            {errors.paymentReferenceNumber && <p className="err">{errors.paymentReferenceNumber}</p>}
          </div>

        </div>
      </section>

      {/* SECTION 7 – DOCUMENT UPLOADS */}
      <section id="sec-7" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 7 – Document Uploads</h3>
          <small>
            Allowed: PDF, JPG, JPEG, PNG • Max {appSettings?.maxUploadSizeMB || 5} MB
          </small>
        </div>

        {errors._documents && <div className="notice error">{errors._documents}</div>}

        <div className="grid g3" style={{ alignItems: 'end' }}>
          <div className="field">
            <label>Document Type</label>
            <select
              value={uploadDocType}
              onChange={(e) => setUploadDocType(e.target.value)}
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Select File (PDF / JPG / JPEG / PNG)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="field">
            <button
              type="button"
              className="btn btn-gold"
              disabled={uploading || !selectedFile}
              onClick={() => handleUploadDocument()}
            >
              <FileUp size={15} /> {uploading ? `Uploading ${uploadProgress}%` : 'Upload Document'}
            </button>
          </div>
        </div>

        {selectedFile && (
          <div style={{ marginBottom: '.8rem', fontSize: '.85rem' }}>
            Selected: <strong>{selectedFile.name}</strong> ({formatFileSize(selectedFile.size)})
            {uploading && (
              <div className="progress" style={{ marginTop: '.4rem', marginBottom: 0 }}>
                <div style={{ width: `${uploadProgress}%` }} />
              </div>
            )}
          </div>
        )}

        {attachedDocs.length === 0 ? (
          <p style={{ margin: 0 }}>No documents attached to this filing yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Document Type</th>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Uploaded By</th>
                  <th>Storage</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attachedDocs.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <span className="badge gold">{d.documentType}</span>
                    </td>
                    <td className="mono">{d.fileName}</td>
                    <td>{formatFileSize(d.fileSize)}</td>
                    <td>{d.uploadedBy}</td>
                    <td>
                      <small>
                        {d.storageProvider === 'firebase-storage'
                          ? 'Firebase Storage'
                          : 'Local IndexedDB'}
                      </small>
                    </td>
                    <td>
                      <div className="td-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setPreviewDoc(d)}
                        >
                          <Eye size={13} /> Preview
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => downloadDocument(d)}
                        >
                          <Download size={13} /> Download
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => setDeleteDocTarget(d)}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 8 – FORM REMARKS */}
      <section id="sec-8" className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="form-section-head">
          <h3 style={{ margin: 0 }}>Section 8 – Form Remarks</h3>
        </div>

        <div className="grid g3">
          <div className="field">
            <label>Remark Category</label>
            <select
              value={form.remarkCategory}
              onChange={(e) => updateField('remarkCategory', e.target.value)}
            >
              <option value="General">General</option>
              <option value="Missing documents">Missing documents</option>
              <option value="Turnover clarification">Turnover clarification</option>
              <option value="Tax calculation clarification">Tax calculation clarification</option>
              <option value="Payment-related notes">Payment-related notes</option>
              <option value="Filing-related notes">Filing-related notes</option>
            </select>
          </div>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label>Remarks & Review Notes</label>
          <textarea
            rows={3}
            value={form.remarks}
            onChange={(e) => updateField('remarks', e.target.value)}
            placeholder="Record missing documents, turnover clarifications, statutory exemptions, or payment notes..."
          />
        </div>
      </section>

      {/* FORM BUTTONS */}
      <div className="glass">
        <div className="form-actions" style={{ borderTop: 0, paddingTop: 0 }}>
          <button type="button" className="btn" onClick={() => navigate('/filings')}>
            Cancel
          </button>
          <button type="button" className="btn" onClick={handleCalculateOnly}>
            <Calculator size={15} /> Calculate SSCL
          </button>
          <button
            type="button"
            className="btn"
            disabled={submitting}
            onClick={() => executeSave('draft')}
          >
            <Save size={15} /> Save as Draft
          </button>
          <button
            type="button"
            className="btn btn-green"
            disabled={submitting}
            onClick={() => executeSave('save')}
          >
            <Save size={15} /> Save Filing
          </button>
          <button
            type="button"
            className="btn btn-gold"
            disabled={submitting}
            onClick={() => {
              const validation = validateFilingForm(form, {
                mode: 'submit',
                appSettings,
                documents: attachedDocs,
              });
              if (Object.keys(validation).length > 0) {
                setErrors(validation);
                addFlash(
                  validation._documents ||
                    'Please complete all mandatory submission fields before submitting.',
                  'error'
                );
                return;
              }
              setConfirmSubmitOpen(true);
            }}
          >
            <Send size={15} /> Submit Filing
          </button>
        </div>
      </div>

      <DocumentPreviewModal docRecord={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        open={Boolean(deleteDocTarget)}
        title="Remove Supporting Document"
        message={
          deleteDocTarget
            ? `Remove "${deleteDocTarget.fileName}" (${deleteDocTarget.documentType}) from this filing?`
            : ''
        }
        confirmLabel="Remove Document"
        danger
        onConfirm={handleConfirmDeleteDoc}
        onCancel={() => setDeleteDocTarget(null)}
      />

      <ConfirmDialog
        open={confirmSubmitOpen}
        title="Confirm Final STF Filing Submission"
        message={`Submit SSCL return for "${form.companyName}" (TIN: ${form.tinNumber}, ${form.quarter} ${form.assessmentYear}) with Gross SSCL Payable of ${formatLKR(calc.grossSsclPayable)}?`}
        confirmLabel="Confirm & Submit Filing"
        busy={submitting}
        onConfirm={() => executeSave('submit')}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </div>
  );
}
