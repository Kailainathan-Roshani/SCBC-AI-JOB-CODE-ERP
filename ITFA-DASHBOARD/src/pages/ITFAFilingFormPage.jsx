import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import {
  DEFAULT_ASSESSMENT_YEARS,
  FILING_STATUSES,
  GENDERS,
  MARITAL_STATUSES,
  PERSONAL_RELIEF_REFERENCE_LKR,
  createEmptyTaxRuleForYear,
} from '../utils/constants';
import { deriveIncomeType, formatLKR, toNumber } from '../utils/formatters';
import { calculateITFATax } from '../utils/taxCalculator';
import {
  computeMissingItems,
  validateFilingForSubmit,
  validateTaxpayerForm,
} from '../utils/validators';
import {
  getClientById,
  getFilingById,
  listDocumentsByFiling,
  saveClient,
  saveFiling,
} from '../services/firestoreService';
import { uploadITFADocument } from '../services/storageService';
import DocumentSection from '../components/DocumentSection';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

const SECTIONS = [
  { id: 'A', label: 'A. Personal Details' },
  { id: 'B', label: 'B. Employment' },
  { id: 'C', label: 'C. Other Income' },
  { id: 'D', label: 'D. Deductions & Reliefs' },
  { id: 'E', label: 'E. Tax Calculation' },
  { id: 'F', label: 'F. Filing Details' },
  { id: 'G', label: 'G. Documents' },
];

const EMPTY_PERSONAL = {
  fullName: '',
  nicNumber: '',
  tinNumber: '',
  vtinNumber: '',
  dateOfBirth: '',
  gender: '',
  maritalStatus: 'Single',
  spouseName: '',
  residentialAddress: '',
  phoneNumber: '',
  emailAddress: '',
  bankName: '',
  bankBranch: '',
  bankAccountNumber: '',
  bankAccountHolder: '',
};

const EMPTY_EMPLOYMENT = {
  employerName: '',
  employerTin: '',
  designation: '',
  annualSalary: '',
  apitDeducted: '',
  epf: '',
  etf: '',
};

const EMPTY_OTHER_INCOME = {
  businessIncome: '',
  rentalIncome: '',
  bankInterest: '',
  dividendIncome: '',
  foreignIncome: '',
  otherIncome: '',
  aitCredits: '',
};

const EMPTY_DEDUCTIONS = {
  personalRelief: '',
  lifeInsurance: '',
  donations: '',
  solarRelief: '',
  qualifyingPayments: '',
  otherReliefs: '',
};

const EMPTY_FILING_DETAILS = {
  filingDate: '',
  acknowledgementNumber: '',
  paymentDate: '',
  paymentReceipt: '',
  staffRemarks: '',
};

export default function ITFAFilingFormPage() {
  const { filingId } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(filingId);
  const navigate = useNavigate();

  const {
    clients,
    settings,
    taxRulesByYear,
    selectedAssessmentYear,
    workingAsStaff,
    refreshAll,
    showFlash,
    isStorageConfigured,
  } = useITFA();

  const years = settings?.assessmentYears?.length
    ? settings.assessmentYears
    : DEFAULT_ASSESSMENT_YEARS;

  const [activeSection, setActiveSection] = useState('A');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [selectedClientId, setSelectedClientId] = useState('');
  const [assessmentYear, setAssessmentYear] = useState(() =>
    selectedAssessmentYear && selectedAssessmentYear !== 'ALL'
      ? selectedAssessmentYear
      : settings?.defaultAssessmentYear || '2025/2026'
  );
  const [filingStatus, setFilingStatus] = useState('Draft');
  const [previousStatus, setPreviousStatus] = useState(null);

  const [personal, setPersonal] = useState(EMPTY_PERSONAL);
  const [employment, setEmployment] = useState(EMPTY_EMPLOYMENT);
  const [otherIncome, setOtherIncome] = useState(EMPTY_OTHER_INCOME);
  const [deductions, setDeductions] = useState(EMPTY_DEDUCTIONS);
  const [filingDetails, setFilingDetails] = useState(EMPTY_FILING_DETAILS);
  const [documents, setDocuments] = useState([]);
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [errors, setErrors] = useState({});

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [manualCalcTriggered, setManualCalcTriggered] = useState(false);

  // Load existing filing if editing, or pre-fill client if query param provided
  useEffect(() => {
    let active = true;
    (async () => {
      if (isEdit) {
        setLoading(true);
        try {
          const [filing, docs] = await Promise.all([
            getFilingById(filingId),
            listDocumentsByFiling(filingId),
          ]);
          if (!active) return;
          if (!filing) {
            showFlash('ITFA Filing record not found.', 'error');
            navigate('/filings');
            return;
          }
          setSelectedClientId(filing.clientId || '');
          setAssessmentYear(filing.assessmentYear || '2025/2026');
          setFilingStatus(filing.filingStatus || 'Draft');
          setPreviousStatus(filing.filingStatus || 'Draft');
          setPersonal({ ...EMPTY_PERSONAL, ...(filing.personal || {}) });
          setEmployment({ ...EMPTY_EMPLOYMENT, ...(filing.employment || {}) });
          setOtherIncome({ ...EMPTY_OTHER_INCOME, ...(filing.otherIncome || {}) });
          setDeductions({ ...EMPTY_DEDUCTIONS, ...(filing.deductions || {}) });
          setFilingDetails({ ...EMPTY_FILING_DETAILS, ...(filing.filingDetails || {}) });
          setDocuments(docs);
          setIsDirty(false);
        } catch (err) {
          if (active) showFlash(err.message || 'Failed to load ITFA filing.', 'error');
        } finally {
          if (active) setLoading(false);
        }
      } else {
        const qpClientId = searchParams.get('clientId');
        if (qpClientId) {
          const c = clients.find((item) => item.id === qpClientId) || (await getClientById(qpClientId));
          if (active && c) {
            setSelectedClientId(c.id);
            setPersonal({ ...EMPTY_PERSONAL, ...c });
          }
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [filingId, isEdit, searchParams, clients, navigate, showFlash]);

  const currentTaxRule = useMemo(
    () => taxRulesByYear[assessmentYear] || createEmptyTaxRuleForYear(assessmentYear),
    [taxRulesByYear, assessmentYear]
  );

  // Live reactive calculation using pure module (never invents rates)
  const calculation = useMemo(
    () =>
      calculateITFATax({
        employment,
        otherIncome,
        deductions,
        taxRule: currentTaxRule,
        settings,
      }),
    [employment, otherIncome, deductions, currentTaxRule, settings]
  );

  const missingCheck = useMemo(
    () =>
      computeMissingItems({
        personal,
        employment,
        otherIncome,
        deductions,
        calculation,
        documents: [
          ...documents,
          ...queuedFiles.map((q) => ({ documentType: q.documentType })),
        ],
        taxRule: currentTaxRule,
      }),
    [personal, employment, otherIncome, deductions, calculation, documents, queuedFiles, currentTaxRule]
  );

  const handleSelectExistingClient = (cid) => {
    setSelectedClientId(cid);
    setIsDirty(true);
    if (!cid) {
      setPersonal(EMPTY_PERSONAL);
      return;
    }
    const found = clients.find((c) => c.id === cid);
    if (found) {
      setPersonal({ ...EMPTY_PERSONAL, ...found });
      setErrors({});
    }
  };

  const updateSectionField = (setter) => (field, value) => {
    setter((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setIsDirty(true);
  };

  const handleApplyPersonalReliefRef = () => {
    const refVal =
      currentTaxRule?.reliefs?.personalRelief?.defaultAmount ||
      PERSONAL_RELIEF_REFERENCE_LKR;
    updateSectionField(setDeductions)('personalRelief', String(refVal));
  };

  const handleCalculateTax = () => {
    setManualCalcTriggered(true);
    setActiveSection('E');
    if (!calculation.rulesVerified) {
      showFlash(
        `Tax rules for ${assessmentYear} are not verified. Official tax liability cannot be calculated yet.`,
        'error'
      );
    } else {
      showFlash('ITFA tax calculation updated using verified rules.', 'success');
    }
  };

  const persistFiling = async (actionType) => {
    // actionType: 'draft' | 'save' | 'submit'
    if (actionType === 'submit' && (previousStatus === 'Filed' || previousStatus === 'Paid')) {
      showFlash('This ITFA filing has already been submitted.', 'info');
      return;
    }

    if (actionType === 'save') {
      const pErrors = validateTaxpayerForm(personal, settings);
      if (Object.keys(pErrors).length > 0) {
        setErrors(pErrors);
        setActiveSection('A');
        showFlash('Please resolve personal details validation errors before saving.', 'error');
        return;
      }
    }

    if (actionType === 'draft') {
      if (!String(personal.fullName || '').trim() && !selectedClientId) {
        setErrors({ fullName: 'Enter at least Full Name (or select a taxpayer) to save a draft.' });
        setActiveSection('A');
        showFlash('Enter at least Full Name to save a draft.', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      // Ensure we have a valid clientId in `clients` collection
      let clientId = selectedClientId;
      if (!clientId) {
        // Validate minimal TIN/NIC before creating client record
        const pErrors = validateTaxpayerForm(personal, settings);
        if (Object.keys(pErrors).length > 0) {
          setErrors(pErrors);
          setActiveSection('A');
          showFlash(
            'To create a new taxpayer record, please enter valid Full Name, NIC, and TIN.',
            'error'
          );
          setSaving(false);
          return;
        }
        clientId = await saveClient(personal, null, workingAsStaff);
        setSelectedClientId(clientId);
      } else if (actionType !== 'draft') {
        // Keep taxpayer master record updated only if valid
        const pErrors = validateTaxpayerForm(personal, settings);
        if (Object.keys(pErrors).length === 0) {
          await saveClient(personal, clientId, workingAsStaff);
        }
      }

      const incomeType = deriveIncomeType({
        ...employment,
        ...otherIncome,
      });

      const resolvedStatus =
        actionType === 'submit'
          ? 'Filed'
          : actionType === 'draft'
          ? missingCheck.missingDocuments.length > 0 && filingStatus === 'Pending Documents'
            ? 'Pending Documents'
            : filingStatus === 'Filed' || filingStatus === 'Paid'
            ? filingStatus
            : missingCheck.missingDocuments.length > 0
            ? 'Pending Documents'
            : 'Draft'
          : filingStatus;

      const payload = {
        clientId,
        clientName: personal.fullName.trim(),
        tinNumber: personal.tinNumber.trim().toUpperCase(),
        nicNumber: personal.nicNumber.trim().toUpperCase(),
        assessmentYear,
        incomeType,
        filingStatus: resolvedStatus,
        personal: { ...personal },
        employment: { ...employment },
        otherIncome: { ...otherIncome },
        deductions: { ...deductions },
        calculation: { ...calculation },
        filingDetails: { ...filingDetails },
        missingFields: missingCheck.missingFields,
        missingDocuments: missingCheck.missingDocuments,
        assignedStaffId: workingAsStaff?.id || '',
        assignedStaffName: workingAsStaff?.fullName || 'Unselected Staff',
      };

      const savedFilingId = await saveFiling({
        filingId: isEdit ? filingId : null,
        filingPayload: payload,
        actionType,
        previousStatus,
        staff: workingAsStaff,
      });

      // Upload any queued files now that clientId and savedFilingId are guaranteed
      if (queuedFiles.length > 0) {
        if (!isStorageConfigured) {
          showFlash(
            'Filing saved, but queued documents could not upload because Firebase Storage is not configured.',
            'info'
          );
        } else {
          const uploadedDocs = [];
          for (const q of queuedFiles) {
            const meta = await uploadITFADocument({
              file: q.file,
              documentType: q.documentType,
              clientId,
              clientName: personal.fullName.trim(),
              tinNumber: personal.tinNumber.trim().toUpperCase(),
              filingId: savedFilingId,
              assessmentYear,
              staff: workingAsStaff,
              settings,
            });
            uploadedDocs.push(meta);
          }
          setDocuments((prev) => [...uploadedDocs, ...prev]);
          setQueuedFiles([]);
        }
      }

      setIsDirty(false);
      await refreshAll();
      showFlash('ITFA Filing Successfully Saved!', 'success');
      navigate(`/filings/${savedFilingId}`);
    } catch (err) {
      showFlash(err.message || 'Failed to save ITFA filing.', 'error');
    } finally {
      setSaving(false);
      setConfirmSubmitOpen(false);
    }
  };

  const handleAttemptSubmit = () => {
    const allDocs = [
      ...documents,
      ...queuedFiles.map((q) => ({ documentType: q.documentType })),
    ];
    const submitErrors = validateFilingForSubmit({
      personal,
      employment,
      otherIncome,
      deductions,
      calculation,
      documents: allDocs,
      taxRule: currentTaxRule,
      settings,
    });

    if (Object.keys(submitErrors).length > 0) {
      setErrors(submitErrors);
      const firstErr = Object.values(submitErrors)[0];
      showFlash(firstErr, 'error', 6500);
      if (submitErrors.docNicCopy || submitErrors.docT10 || submitErrors.docBankInterest || submitErrors.docRentAgreement || submitErrors.docDonation || submitErrors.docInsurance) {
        setActiveSection('G');
      } else if (submitErrors.taxRules) {
        setActiveSection('E');
      } else {
        setActiveSection('A');
      }
      return;
    }

    setConfirmSubmitOpen(true);
  };

  const handleCancelClick = () => {
    if (isDirty) {
      setConfirmCancelOpen(true);
    } else {
      navigate(-1);
    }
  };

  if (loading) return <LoadingSpinner text="Loading ITFA filing form..." />;

  const currentIdx = SECTIONS.findIndex((s) => s.id === activeSection);
  const progressPct = ((currentIdx + 1) / SECTIONS.length) * 100;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-3">
        <div>
          <div className="eyebrow">ITFA FILING WORKFLOW</div>
          <h1 className="mb-1">
            {isEdit ? `Edit ITFA Filing (${filingId})` : 'New ITFA Filing'}
          </h1>
          <p className="mb-0">
            Assessment Year <strong>{assessmentYear}</strong> • Current Status:{' '}
            <StatusBadge status={filingStatus} />
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <label htmlFor="filingYearTop" className="small muted mb-0">
            Assessment Year:
          </label>
          <select
            id="filingYearTop"
            value={assessmentYear}
            onChange={(e) => {
              setAssessmentYear(e.target.value);
              setIsDirty(true);
            }}
            disabled={isEdit}
            style={{ width: 'auto', minWidth: 140 }}
          >
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section Stepper */}
      <div className="glass mb-3" style={{ padding: '1rem 1.25rem' }}>
        <div className="steps mb-2">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className={`step-pill${activeSection === sec.id ? ' active' : ''}`}
              onClick={() => setActiveSection(sec.id)}
            >
              {sec.label}
            </button>
          ))}
        </div>
        <div className="progress-itfa">
          <div style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Validation summary banner if errors exist */}
      {Object.keys(errors).length > 0 && (
        <div className="notice notice-bad">
          <strong>Please resolve the following before submitting:</strong>
          <ul className="mb-0 mt-1 ps-3 small">
            {Object.entries(errors).map(([k, msg]) => (
              <li key={k}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* SECTION A – PERSONAL DETAILS */}
      {activeSection === 'A' && (
        <div className="glass mb-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <h2 className="mb-0 text-warning">Section A – Personal Details</h2>
            {!isEdit && (
              <div style={{ minWidth: 290 }}>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectExistingClient(e.target.value)}
                  aria-label="Select existing taxpayer"
                >
                  <option value="">— Register New Taxpayer or Select Existing —</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} (TIN: {c.tinNumber} • {c.clientCode || c.id})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <div className={`field${errors.fullName ? ' has-error' : ''}`}>
                <label htmlFor="pFullName">Full Name *</label>
                <input
                  id="pFullName"
                  type="text"
                  value={personal.fullName}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('fullName', e.target.value)
                  }
                />
                {errors.fullName && <p className="err">{errors.fullName}</p>}
              </div>
            </div>

            <div className="col-md-3">
              <div className={`field${errors.nicNumber ? ' has-error' : ''}`}>
                <label htmlFor="pNic">NIC Number *</label>
                <input
                  id="pNic"
                  type="text"
                  value={personal.nicNumber}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('nicNumber', e.target.value)
                  }
                  placeholder="12 digits or 9 digits + V/X"
                />
                {errors.nicNumber && <p className="err">{errors.nicNumber}</p>}
              </div>
            </div>

            <div className="col-md-3">
              <div className={`field${errors.tinNumber ? ' has-error' : ''}`}>
                <label htmlFor="pTin">TIN Number *</label>
                <input
                  id="pTin"
                  type="text"
                  value={personal.tinNumber}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('tinNumber', e.target.value)
                  }
                  placeholder="10 digits"
                />
                {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
              </div>
            </div>

            <div className="col-md-3">
              <div className={`field${errors.vtinNumber ? ' has-error' : ''}`}>
                <label htmlFor="pVtin">VTIN Number</label>
                <input
                  id="pVtin"
                  type="text"
                  value={personal.vtinNumber}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('vtinNumber', e.target.value)
                  }
                />
                {errors.vtinNumber && <p className="err">{errors.vtinNumber}</p>}
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="pDob">Date of Birth</label>
                <input
                  id="pDob"
                  type="date"
                  value={personal.dateOfBirth}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('dateOfBirth', e.target.value)
                  }
                />
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="pGender">Gender</label>
                <select
                  id="pGender"
                  value={personal.gender}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('gender', e.target.value)
                  }
                >
                  <option value="">Select...</option>
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="pMarital">Marital Status</label>
                <select
                  id="pMarital"
                  value={personal.maritalStatus}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('maritalStatus', e.target.value)
                  }
                >
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {personal.maritalStatus === 'Married' && (
              <div className="col-md-6">
                <div className={`field${errors.spouseName ? ' has-error' : ''}`}>
                  <label htmlFor="pSpouse">Spouse Name *</label>
                  <input
                    id="pSpouse"
                    type="text"
                    value={personal.spouseName}
                    onChange={(e) =>
                      updateSectionField(setPersonal)('spouseName', e.target.value)
                    }
                  />
                  {errors.spouseName && <p className="err">{errors.spouseName}</p>}
                </div>
              </div>
            )}

            <div className="col-md-3">
              <div className={`field${errors.phoneNumber ? ' has-error' : ''}`}>
                <label htmlFor="pPhone">Phone Number (10 digits)</label>
                <input
                  id="pPhone"
                  type="tel"
                  value={personal.phoneNumber}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('phoneNumber', e.target.value)
                  }
                />
                {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
              </div>
            </div>

            <div className="col-md-3">
              <div className={`field${errors.emailAddress ? ' has-error' : ''}`}>
                <label htmlFor="pEmail">Email Address</label>
                <input
                  id="pEmail"
                  type="email"
                  value={personal.emailAddress}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('emailAddress', e.target.value)
                  }
                />
                {errors.emailAddress && <p className="err">{errors.emailAddress}</p>}
              </div>
            </div>

            <div className="col-12">
              <div className="field">
                <label htmlFor="pAddress">Residential Address</label>
                <textarea
                  id="pAddress"
                  rows={2}
                  value={personal.residentialAddress}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('residentialAddress', e.target.value)
                  }
                />
              </div>
            </div>
          </div>

          <hr className="border-secondary border-opacity-25 my-3" />
          <h3 className="text-info mb-2">
            Bank Account Details (Required when Refund is claimed)
          </h3>
          <div className="row g-3">
            <div className="col-md-3">
              <div className={`field${errors.bankName ? ' has-error' : ''}`}>
                <label htmlFor="pBankName">Bank Name</label>
                <input
                  id="pBankName"
                  type="text"
                  value={personal.bankName}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('bankName', e.target.value)
                  }
                />
                {errors.bankName && <p className="err">{errors.bankName}</p>}
              </div>
            </div>
            <div className="col-md-3">
              <div className="field">
                <label htmlFor="pBankBranch">Bank Branch</label>
                <input
                  id="pBankBranch"
                  type="text"
                  value={personal.bankBranch}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('bankBranch', e.target.value)
                  }
                />
              </div>
            </div>
            <div className="col-md-3">
              <div className={`field${errors.bankAccountNumber ? ' has-error' : ''}`}>
                <label htmlFor="pBankAcc">Account Number</label>
                <input
                  id="pBankAcc"
                  type="text"
                  value={personal.bankAccountNumber}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('bankAccountNumber', e.target.value)
                  }
                />
                {errors.bankAccountNumber && (
                  <p className="err">{errors.bankAccountNumber}</p>
                )}
              </div>
            </div>
            <div className="col-md-3">
              <div className={`field${errors.bankAccountHolder ? ' has-error' : ''}`}>
                <label htmlFor="pBankHolder">Account Holder Name</label>
                <input
                  id="pBankHolder"
                  type="text"
                  value={personal.bankAccountHolder}
                  onChange={(e) =>
                    updateSectionField(setPersonal)('bankAccountHolder', e.target.value)
                  }
                />
                {errors.bankAccountHolder && (
                  <p className="err">{errors.bankAccountHolder}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B – EMPLOYMENT DETAILS */}
      {activeSection === 'B' && (
        <div className="glass mb-3">
          <h2 className="mb-3 text-warning">Section B – Employment Details</h2>
          <div className="row g-3">
            <div className="col-md-4">
              <div className="field">
                <label htmlFor="eEmployer">Employer Name</label>
                <input
                  id="eEmployer"
                  type="text"
                  value={employment.employerName}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('employerName', e.target.value)
                  }
                />
              </div>
            </div>
            <div className="col-md-4">
              <div className="field">
                <label htmlFor="eEmployerTin">Employer TIN</label>
                <input
                  id="eEmployerTin"
                  type="text"
                  value={employment.employerTin}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('employerTin', e.target.value)
                  }
                />
              </div>
            </div>
            <div className="col-md-4">
              <div className="field">
                <label htmlFor="eDesignation">Designation</label>
                <input
                  id="eDesignation"
                  type="text"
                  value={employment.designation}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('designation', e.target.value)
                  }
                />
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="eSalary">Annual Salary (LKR)</label>
                <input
                  id="eSalary"
                  type="number"
                  min="0"
                  step="0.01"
                  value={employment.annualSalary}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('annualSalary', e.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="eApit">APIT Deducted (LKR)</label>
                <input
                  id="eApit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={employment.apitDeducted}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('apitDeducted', e.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="eEpf">EPF (LKR)</label>
                <input
                  id="eEpf"
                  type="number"
                  min="0"
                  step="0.01"
                  value={employment.epf}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('epf', e.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="col-md-3">
              <div className="field">
                <label htmlFor="eEtf">ETF (LKR)</label>
                <input
                  id="eEtf"
                  type="number"
                  min="0"
                  step="0.01"
                  value={employment.etf}
                  onChange={(e) =>
                    updateSectionField(setEmployment)('etf', e.target.value)
                  }
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {toNumber(employment.annualSalary) > 0 && (
            <div className="notice notice-cyan mt-3 mb-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span>
                <i className="bi bi-file-earmark-check me-2" />
                Salary income entered: <strong>T10 Certificate</strong> upload is required
                in Section G before final submission.
              </span>
              <button
                type="button"
                className="btn-itfa btn-cyan btn-sm-itfa"
                onClick={() => setActiveSection('G')}
              >
                Go to Document Uploads
              </button>
            </div>
          )}
        </div>
      )}

      {/* SECTION C – OTHER INCOME */}
      {activeSection === 'C' && (
        <div className="glass mb-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h2 className="mb-1 text-warning">Section C – Other Income (LKR)</h2>
              <p className="mb-0 small">
                Leave non-applicable fields blank; blanks are treated as LKR 0.00 during calculation.
              </p>
            </div>
            <button
              type="button"
              className="btn-itfa btn-cyan btn-sm-itfa"
              onClick={() => setActiveSection('G')}
            >
              <i className="bi bi-paperclip" /> Upload Supporting Documents
            </button>
          </div>

          <div className="row g-3">
            {[
              ['businessIncome', 'Business Income (LKR)'],
              ['rentalIncome', 'Rental Income (LKR)'],
              ['bankInterest', 'Bank Interest (LKR)'],
              ['dividendIncome', 'Dividend Income (LKR)'],
              ['foreignIncome', 'Foreign Income (LKR)'],
              ['otherIncome', 'Other Income (LKR)'],
              ['aitCredits', 'AIT / Withholding Tax Credits (LKR)'],
            ].map(([key, label]) => (
              <div className="col-md-4" key={key}>
                <div className="field">
                  <label htmlFor={`oi_${key}`}>{label}</label>
                  <input
                    id={`oi_${key}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={otherIncome[key]}
                    onChange={(e) =>
                      updateSectionField(setOtherIncome)(key, e.target.value)
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION D – DEDUCTIONS AND RELIEFS */}
      {activeSection === 'D' && (
        <div className="glass mb-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h2 className="mb-1 text-warning">
                Section D – Deductions and Reliefs ({assessmentYear})
              </h2>
              <p className="mb-0 small">
                Relief eligibility and caps are governed by the configured ITFA rules for {assessmentYear}.
                Personal Relief reference value: {formatLKR(PERSONAL_RELIEF_REFERENCE_LKR)}.
              </p>
            </div>
            <StatusBadge
              status={currentTaxRule.verificationStatus}
              label={`Rules: ${currentTaxRule.verificationStatus}`}
            />
          </div>

          {currentTaxRule.verificationStatus !== 'verified' && (
            <div className="notice">
              Reliefs will only be applied once {assessmentYear} rules are enabled and marked{' '}
              <strong>Verified</strong> in{' '}
              <Link to="/settings" className="text-info text-decoration-underline">
                Settings &amp; ITFA Rules
              </Link>
              .
            </div>
          )}

          <div className="row g-3">
            {[
              ['personalRelief', 'Personal Relief (LKR)'],
              ['lifeInsurance', 'Life Insurance Premium (LKR)'],
              ['donations', 'Donations (LKR)'],
              ['solarRelief', 'Solar Relief (LKR)'],
              ['qualifyingPayments', 'Qualifying Payments (LKR)'],
              ['otherReliefs', 'Other Applicable Reliefs (LKR)'],
            ].map(([key, label]) => {
              const cfg = currentTaxRule?.reliefs?.[key];
              const isEnabled = Boolean(cfg?.enabled);
              const cap = toNumber(cfg?.maxCap);

              return (
                <div className="col-md-4" key={key}>
                  <div className="glass" style={{ padding: '1rem' }}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="small fw-semibold">{label}</span>
                      <span className={`badge-itfa ${isEnabled ? 'ok' : 'muted'}`}>
                        {isEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={deductions[key]}
                      onChange={(e) =>
                        updateSectionField(setDeductions)(key, e.target.value)
                      }
                      placeholder="0.00"
                    />
                    <div className="d-flex justify-content-between align-items-center mt-2">
                      <small className="muted">
                        {isEnabled
                          ? cap > 0
                            ? `Max Cap: ${formatLKR(cap)}`
                            : 'No upper cap set'
                          : 'Not active for this year'}
                      </small>
                      {key === 'personalRelief' && isEnabled && (
                        <button
                          type="button"
                          className="btn-itfa btn-sm-itfa"
                          onClick={handleApplyPersonalReliefRef}
                        >
                          Use Ref
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION E – AUTOMATIC TAX CALCULATION */}
      {activeSection === 'E' && (
        <div className="glass mb-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h2 className="mb-1 text-warning">
                Section E – Automatic Tax Calculation ({assessmentYear})
              </h2>
              <p className="mb-0 small">
                All calculated fields are read-only and derived strictly from verified ITFA rules for {assessmentYear}.
              </p>
            </div>
            <button
              type="button"
              className="btn-itfa btn-cyan"
              onClick={handleCalculateTax}
            >
              <i className="bi bi-calculator" /> Recalculate Tax
            </button>
          </div>

          {!calculation.rulesVerified && (
            <div className="notice notice-bad">
              <strong>
                <i className="bi bi-shield-exclamation me-2" />
                Unverified / Missing Tax Rules for {assessmentYear}
              </strong>
              <p className="mb-2 mt-1 small text-light">
                {calculation.calculationNotice}
              </p>
              <div className="d-flex gap-2 flex-wrap">
                <Link to="/settings" className="btn-itfa btn-sm-itfa btn-gold">
                  Open Settings &amp; ITFA Rules
                </Link>
                <span className="small align-self-center">
                  You may still save this filing as a <strong>Draft</strong> and complete calculation later.
                </span>
              </div>
            </div>
          )}

          {manualCalcTriggered && calculation.rulesVerified && (
            <div className="notice notice-ok">
              Calculation verified against {assessmentYear} ITFA Tax Rules
              {currentTaxRule.verifiedReference
                ? ` (${currentTaxRule.verifiedReference})`
                : ''}
              .
            </div>
          )}

          <div className="row g-3 mb-4">
            {[
              ['Total Income', formatLKR(calculation.totalIncome)],
              [
                'Total Deductions',
                calculation.rulesVerified
                  ? formatLKR(calculation.totalDeductions)
                  : 'Pending Verified Rules',
              ],
              [
                'Taxable Income',
                calculation.rulesVerified
                  ? formatLKR(calculation.taxableIncome)
                  : 'Pending Verified Rules',
              ],
              [
                'Tax Payable (Gross Tax)',
                calculation.rulesVerified
                  ? formatLKR(calculation.taxPayable)
                  : 'Pending Verified Rules',
              ],
              ['APIT Credits', formatLKR(calculation.apitCredits)],
              ['AIT Credits', formatLKR(calculation.aitCredits)],
              [
                'Balance Tax Payable',
                calculation.rulesVerified
                  ? formatLKR(calculation.balanceTaxPayable)
                  : 'Pending Verified Rules',
              ],
              [
                'Refund Amount',
                calculation.rulesVerified
                  ? formatLKR(calculation.refundAmount)
                  : 'Pending Verified Rules',
              ],
            ].map(([label, val]) => (
              <div className="col-md-3" key={label}>
                <div className="field mb-0">
                  <label>{label}</label>
                  <input type="text" readOnly value={val} />
                </div>
              </div>
            ))}
          </div>

          {calculation.rulesVerified && calculation.bracketBreakdown.length > 0 && (
            <div>
              <h3 className="mb-2 text-info">Progressive Tax Bracket Breakdown</h3>
              <div className="table-wrap">
                <table className="itfa-table">
                  <thead>
                    <tr>
                      <th>Bracket</th>
                      <th>Rate</th>
                      <th>Taxable Slice</th>
                      <th>Tax Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculation.bracketBreakdown.map((b, idx) => (
                      <tr key={idx}>
                        <td>{b.label}</td>
                        <td>{b.rate}%</td>
                        <td>{formatLKR(b.taxableSlice)}</td>
                        <td className="fw-semibold">{formatLKR(b.taxAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION F – FILING DETAILS */}
      {activeSection === 'F' && (
        <div className="glass mb-3">
          <h2 className="mb-1 text-warning">Section F – Filing Details</h2>
          <p className="mb-3 small">
            Manual staff record-keeping for filing status, acknowledgement, and manual payment tracking (no online payment processing).
          </p>

          <div className="row g-3">
            <div className="col-md-4">
              <div className="field">
                <label htmlFor="fStatus">Filing Status</label>
                <select
                  id="fStatus"
                  value={filingStatus}
                  onChange={(e) => {
                    setFilingStatus(e.target.value);
                    setIsDirty(true);
                  }}
                >
                  {FILING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-md-4">
              <div className="field">
                <label htmlFor="fDate">Filing Date</label>
                <input
                  id="fDate"
                  type="date"
                  value={filingDetails.filingDate}
                  onChange={(e) =>
                    updateSectionField(setFilingDetails)('filingDate', e.target.value)
                  }
                />
              </div>
            </div>

            <div className="col-md-4">
              <div className="field">
                <label htmlFor="fAck">Acknowledgement Number</label>
                <input
                  id="fAck"
                  type="text"
                  value={filingDetails.acknowledgementNumber}
                  onChange={(e) =>
                    updateSectionField(setFilingDetails)(
                      'acknowledgementNumber',
                      e.target.value
                    )
                  }
                  placeholder="IRD Acknowledgement No."
                />
              </div>
            </div>

            <div className="col-md-4">
              <div className="field">
                <label htmlFor="fPayDate">Payment Date (Manual Record)</label>
                <input
                  id="fPayDate"
                  type="date"
                  value={filingDetails.paymentDate}
                  onChange={(e) =>
                    updateSectionField(setFilingDetails)('paymentDate', e.target.value)
                  }
                />
              </div>
            </div>

            <div className="col-md-8">
              <div className="field">
                <label htmlFor="fPayReceipt">Payment Receipt Reference</label>
                <input
                  id="fPayReceipt"
                  type="text"
                  value={filingDetails.paymentReceipt}
                  onChange={(e) =>
                    updateSectionField(setFilingDetails)('paymentReceipt', e.target.value)
                  }
                  placeholder="Bank slip / receipt number (upload copy in Section G)"
                />
              </div>
            </div>

            <div className="col-12">
              <div className="field">
                <label htmlFor="fRemarks">Staff Remarks</label>
                <textarea
                  id="fRemarks"
                  rows={3}
                  value={filingDetails.staffRemarks}
                  onChange={(e) =>
                    updateSectionField(setFilingDetails)('staffRemarks', e.target.value)
                  }
                  placeholder="Internal staff notes on missing items, verification, or follow-ups..."
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION G – DOCUMENT UPLOADS */}
      {activeSection === 'G' && (
        <div className="glass mb-3">
          <h2 className="mb-1 text-warning">Section G – Document Uploads</h2>
          <p className="mb-3 small">
            Upload supporting ITFA documents securely linked to this taxpayer and assessment year.
          </p>

          {(missingCheck.missingDocuments.length > 0 ||
            missingCheck.missingFields.length > 0) && (
            <div className="notice mb-3">
              <strong>Checklist Reminders before Submission:</strong>
              <div className="small mt-1">
                {missingCheck.missingDocuments.length > 0 && (
                  <div>
                    Missing Documents: {missingCheck.missingDocuments.join(', ')}
                  </div>
                )}
                {missingCheck.missingFields.length > 0 && (
                  <div>
                    Missing Fields: {missingCheck.missingFields.join(', ')}
                  </div>
                )}
              </div>
            </div>
          )}

          <DocumentSection
            documents={documents}
            onDocumentsChange={setDocuments}
            clientId={selectedClientId}
            clientName={personal.fullName}
            tinNumber={personal.tinNumber}
            filingId={isEdit ? filingId : null}
            assessmentYear={assessmentYear}
            allowPreSaveQueue={!isEdit}
            queuedFiles={queuedFiles}
            onQueuedFilesChange={setQueuedFiles}
          />
        </div>
      )}

      {/* Navigation & Action Buttons Bar */}
      <div className="glass">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn-itfa"
              disabled={currentIdx <= 0}
              onClick={() => setActiveSection(SECTIONS[currentIdx - 1].id)}
            >
              &larr; Previous
            </button>
            <button
              type="button"
              className="btn-itfa"
              disabled={currentIdx >= SECTIONS.length - 1}
              onClick={() => setActiveSection(SECTIONS[currentIdx + 1].id)}
            >
              Next &rarr;
            </button>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <button
              type="button"
              className="btn-itfa btn-danger-itfa"
              onClick={handleCancelClick}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-itfa"
              onClick={() => persistFiling('draft')}
              disabled={saving}
            >
              Save as Draft
            </button>
            <button
              type="button"
              className="btn-itfa btn-cyan"
              onClick={handleCalculateTax}
              disabled={saving}
            >
              Calculate Tax
            </button>
            <button
              type="button"
              className="btn-itfa btn-gold"
              onClick={() => persistFiling('save')}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Filing'}
            </button>
            <button
              type="button"
              className="btn-itfa btn-green"
              onClick={handleAttemptSubmit}
              disabled={saving || previousStatus === 'Filed' || previousStatus === 'Paid'}
            >
              <i className="bi bi-check2-circle" /> Submit Filing
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmSubmitOpen}
        title="Confirm ITFA Filing Submission"
        message={`Submit ITFA Filing for ${personal.fullName} (TIN: ${personal.tinNumber}, Assessment Year ${assessmentYear})? Status will change to Filed and be attributed to ${workingAsStaff?.fullName || 'Unselected Staff'}.`}
        confirmLabel="Submit Filing"
        confirmVariant="green"
        loading={saving}
        onConfirm={() => persistFiling('submit')}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmModal
        open={confirmCancelOpen}
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this ITFA filing form. Are you sure you want to leave?"
        confirmLabel="Discard & Leave"
        confirmVariant="danger"
        onConfirm={() => navigate(-1)}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}
