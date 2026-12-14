import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FolderUp,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { isFirebaseConfigured } from './firebase/config';
import {
  deleteIarRequest,
  saveIarRequest,
  subscribeToIarRequests,
  updateIarStatus,
} from './services/iarService';
import { createEmptyIarRecord, getTodayIsoDate } from './utils/idGenerator';
import {
  validateAllSections,
  validateAuditChecklist,
  validateAuditFindings,
  validateAuditRequest,
  validateClientInfo,
  validateFinalReport,
  validateRecommendations,
} from './utils/validation';
import { downloadIarPdf, getIarPdfPreviewUrl } from './utils/pdfGenerator';
import DashboardView from './components/DashboardView';
import WizardSections from './components/WizardSections';
import PdfPreviewModal from './components/PdfPreviewModal';

const WIZARD_STEPS = [
  {
    id: 1,
    sideLabel: 'Client Info',
    short: '1. Client Information',
    title: 'Client Information',
    description: 'Enter verified client contact details, Sri Lankan NIC, and address.',
    icon: UserCheck,
  },
  {
    id: 2,
    sideLabel: 'Audit Request',
    short: '2. Audit Request',
    title: 'Audit Request Details',
    description: 'Specify company details, audit category, period, scope, and optional documents.',
    icon: Building2,
  },
  {
    id: 3,
    sideLabel: 'Checklist',
    short: '3. Audit Checklist',
    title: 'Audit Checklist',
    description: 'Evaluate audit areas, control questions, results, remarks, and optional evidence.',
    icon: CheckSquare,
  },
  {
    id: 4,
    sideLabel: 'Findings',
    short: '4. Audit Findings',
    title: 'Audit Findings',
    description: 'Document audit findings, risk levels, financial impact (LKR), and optional evidence.',
    icon: AlertTriangle,
  },
  {
    id: 5,
    sideLabel: 'Recommendations',
    short: '5. Recommendations',
    title: 'Recommendations',
    description: 'Assign corrective recommendations, responsible owners, and target completion dates.',
    icon: Lightbulb,
  },
  {
    id: 6,
    sideLabel: 'Final Report',
    short: '6. Final Audit Report',
    title: 'Final Audit Report',
    description: 'Complete overall audit opinion, executive summary, conclusion, and auditor comments.',
    icon: FileText,
  },
  {
    id: 7,
    sideLabel: 'Documents',
    short: '7. Document Submission',
    title: 'Document Submission (Optional)',
    description: 'Attach optional supporting documents (<= 150 KB) or free cloud links (Drive/OneDrive) under Spark Free Plan.',
    icon: FolderUp,
  },
  {
    id: 8,
    sideLabel: 'Review & Submit',
    short: '8. Review & Submit',
    title: 'Review, Submit & PDF Export',
    description: 'Verify all sections, submit to Cloud Firestore, and preview or download the IAR PDF.',
    icon: FileCheck2,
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

export default function App() {
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'wizard'
  const [activeStep, setActiveStep] = useState(1);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [record, setRecord] = useState(() => createEmptyIarRecord());
  const [errors, setErrors] = useState({});
  const [completedSteps, setCompletedSteps] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [flash, setFlash] = useState(null);
  const [pdfModal, setPdfModal] = useState({ url: '', requestId: '', targetRecord: null });

  const showFlash = (type, message) => {
    setFlash({ id: Date.now(), type, message });
  };

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToIarRequests(
      (list) => {
        setRequests(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        showFlash('error', `Firestore sync error: ${err.message}`);
      }
    );
    return () => unsubscribe();
  }, []);

  const validateSingleStep = (stepNumber, targetRecord = record) => {
    if (stepNumber === 1) {
      const err = validateClientInfo(targetRecord.clientInfo);
      setErrors((prev) => ({ ...prev, clientInfo: err }));
      return Object.keys(err).length === 0;
    }
    if (stepNumber === 2) {
      const err = validateAuditRequest(targetRecord.auditRequest);
      setErrors((prev) => ({ ...prev, auditRequest: err }));
      return Object.keys(err).length === 0;
    }
    if (stepNumber === 3) {
      const err = validateAuditChecklist(targetRecord.auditChecklist);
      setErrors((prev) => ({ ...prev, auditChecklist: err }));
      return Object.keys(err).length === 0;
    }
    if (stepNumber === 4) {
      const err = validateAuditFindings(targetRecord.auditFindings);
      setErrors((prev) => ({ ...prev, auditFindings: err }));
      return Object.keys(err).length === 0;
    }
    if (stepNumber === 5) {
      const err = validateRecommendations(
        targetRecord.recommendations,
        targetRecord.auditRequest.auditPeriodFrom
      );
      setErrors((prev) => ({ ...prev, recommendations: err }));
      return Object.keys(err).length === 0;
    }
    if (stepNumber === 6) {
      const err = validateFinalReport(targetRecord.finalReport);
      setErrors((prev) => ({ ...prev, finalReport: err }));
      return Object.keys(err).length === 0;
    }
    return true;
  };

  const startNewRequest = () => {
    setRecord(createEmptyIarRecord());
    setIsEditing(false);
    setErrors({});
    setCompletedSteps([]);
    setActiveStep(1);
    setView('wizard');
    setSidebarOpen(false);
  };

  const editExistingRequest = (existing) => {
    setRecord({
      ...createEmptyIarRecord(),
      ...existing,
      finalReport: {
        ...existing.finalReport,
        reportDate: existing.finalReport?.reportDate || getTodayIsoDate(),
      },
    });
    setIsEditing(true);
    setErrors({});
    setCompletedSteps([1, 2, 3, 4, 5, 6, 7]);
    setActiveStep(1);
    setView('wizard');
    setSidebarOpen(false);
  };

  const handleStepNavigation = (stepId) => {
    if (view !== 'wizard') {
      setView('wizard');
    }
    if (activeStep < 8 && validateSingleStep(activeStep)) {
      setCompletedSteps((prev) => (prev.includes(activeStep) ? prev : [...prev, activeStep]));
    }
    setActiveStep(stepId);
    setSidebarOpen(false);
  };

  const handleNextStep = () => {
    if (!validateSingleStep(activeStep)) {
      showFlash('error', 'Please fix the highlighted validation errors before continuing.');
      return;
    }
    setCompletedSteps((prev) => (prev.includes(activeStep) ? prev : [...prev, activeStep]));
    setActiveStep((prev) => Math.min(8, prev + 1));
  };

  const handlePrevStep = () => {
    setActiveStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = async () => {
    const { isValid, sectionErrors } = validateAllSections(record);
    setErrors(sectionErrors);

    if (!isValid) {
      const firstInvalidStep = [
        Object.keys(sectionErrors.clientInfo).length > 0 && 1,
        Object.keys(sectionErrors.auditRequest).length > 0 && 2,
        Object.keys(sectionErrors.auditChecklist).length > 0 && 3,
        Object.keys(sectionErrors.auditFindings).length > 0 && 4,
        Object.keys(sectionErrors.recommendations).length > 0 && 5,
        Object.keys(sectionErrors.finalReport).length > 0 && 6,
      ].find(Boolean);

      showFlash(
        'error',
        `Please complete all required fields. Redirecting to Step ${firstInvalidStep}.`
      );
      if (firstInvalidStep) setActiveStep(firstInvalidStep);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveIarRequest(record, !isEditing);
      setRecord(saved);
      setIsEditing(true);
      setCompletedSteps([1, 2, 3, 4, 5, 6, 7, 8]);
      showFlash(
        'success',
        isEditing
          ? `Audit Record ${saved.requestId} updated successfully.`
          : `IAR Request ${saved.requestId} submitted with status: Pending.`
      );
    } catch (err) {
      showFlash('error', `Failed to save audit request: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (docId, newStatus) => {
    try {
      await updateIarStatus(docId, newStatus);
      if (view === 'wizard' && (record.id === docId || record.requestId === docId)) {
        setRecord((prev) => ({ ...prev, status: newStatus }));
      }
      showFlash('success', `Status updated to "${newStatus}".`);
    } catch (err) {
      showFlash('error', `Unable to update status: ${err.message}`);
    }
  };

  const handleDelete = async (docId, reqId) => {
    const ok = window.confirm(`Delete audit request ${reqId}? This cannot be undone.`);
    if (!ok) return;
    try {
      await deleteIarRequest(docId);
      if (view === 'wizard' && (record.id === docId || record.requestId === docId)) {
        setView('dashboard');
      }
      showFlash('info', `Deleted audit request ${reqId}.`);
    } catch (err) {
      showFlash('error', `Delete failed: ${err.message}`);
    }
  };

  const openPdfPreview = (target) => {
    try {
      const url = getIarPdfPreviewUrl(target);
      setPdfModal({ url, requestId: target.requestId, targetRecord: target });
    } catch (err) {
      showFlash('error', `Failed to generate PDF preview: ${err.message}`);
    }
  };

  const triggerPdfDownload = (target) => {
    try {
      downloadIarPdf(target);
      showFlash('success', `Downloaded IAR PDF for ${target.requestId}.`);
    } catch (err) {
      showFlash('error', `PDF download failed: ${err.message}`);
    }
  };

  const currentStepMeta = WIZARD_STEPS.find((s) => s.id === activeStep) || WIZARD_STEPS[0];
  const progressPercent = Math.round((activeStep / WIZARD_STEPS.length) * 100);

  return (
    <div className="app-frame">
      {/* Topbar */}
      <header className="topbar">
        <div className="container">
          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            <Menu size={18} />
          </button>

          <a
            href="#dashboard"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setView('dashboard');
            }}
          >
            <span className="brand-mark">IAR</span>
            <span className="brand-text">
              <strong>Internal Audit Report Portal</strong>
              <small>IAR Sub System</small>
            </span>
          </a>

          <nav className="nav">
            <button
              type="button"
              className={`nav-link ${view === 'dashboard' ? 'active' : ''}`}
              onClick={() => setView('dashboard')}
            >
              Dashboard
            </button>
            <button
              type="button"
              className={`nav-link ${view === 'wizard' ? 'active' : ''}`}
              onClick={startNewRequest}
            >
              New Audit Request
            </button>
          </nav>

          <div className="top-status" title="">
            
           
          </div>
        </div>
      </header>

      {/* Flash Notifications */}
      {flash && (
        <div className="flash-wrap" role="status" aria-live="polite">
          <div className={`flash ${flash.type}`}>
            <span>{flash.message}</span>
            <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Portal Grid (Left Sidebar + Main Content, matching screenshot) */}
      <div className="portal">
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="side-title">Report Sections</div>

          <button
            type="button"
            className={`side-link ${view === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setView('dashboard');
              setSidebarOpen(false);
            }}
          >
            <span>
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </span>
            <span className="pill">{requests.length}</span>
          </button>

          <div className="label">IAR Workflow</div>

          {WIZARD_STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = view === 'wizard' && activeStep === step.id;
            const isDone = completedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                className={`side-link ${isActive ? 'active' : ''}`}
                onClick={() => handleStepNavigation(step.id)}
              >
                <span>
                  <Icon size={15} />
                  <span>{step.sideLabel}</span>
                </span>
                {isDone && !isActive && (
                  <span style={{ color: 'var(--emerald)', fontSize: '0.75rem' }}>&#10003;</span>
                )}
              </button>
            );
          })}

        
        </aside>

        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice setup-notice">
              <strong>Local Demo Mode Active:</strong> Add your Firebase Spark project keys to <code>.env</code> (see <code>.env.example</code>) to sync live with Cloud Firestore. All forms, validations, status updates, and PDF exports work right now in your browser.
            </div>
          )}

          {view === 'dashboard' ? (
            <DashboardView
              requests={requests}
              loading={loading}
              onNewRequest={startNewRequest}
              onEditRequest={editExistingRequest}
              onStatusChange={handleStatusChange}
              onDeleteRequest={handleDelete}
              onPreviewPdf={openPdfPreview}
              onDownloadPdf={triggerPdfDownload}
            />
          ) : (
            <div>
              {/* Page Heading + Reference + Status Badge (matching screenshot) */}
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    {isEditing ? 'Update Audit Record' : 'New Internal Audit Request'}
                  </span>
                  <h1>Internal Audit &amp; Review</h1>
                  <p>
                    Reference: <strong>{record.requestId}</strong> &bull; Client ID:{' '}
                    <strong>{record.clientId}</strong>
                  </p>
                </div>

                <div className="row" style={{ gap: '0.7rem' }}>
                  <StatusBadge status={record.status} />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setView('dashboard')}
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>

              {/* Horizontal Step Chips (matching screenshot) */}
              <div className="step-scroll" role="tablist" aria-label="IAR Form Steps">
                {WIZARD_STEPS.map((step) => {
                  const isActive = activeStep === step.id;
                  const isDone = completedSteps.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`step-chip ${isActive ? 'active' : ''} ${
                        !isActive && isDone ? 'done' : ''
                      }`}
                      onClick={() => handleStepNavigation(step.id)}
                    >
                      {step.short}
                    </button>
                  );
                })}
              </div>

              {/* Form Shell Card */}
              <div className="glass form-shell">
                <div className="form-topline">
                  <div>
                    <span className="eyebrow">
                      Section {activeStep} of {WIZARD_STEPS.length}
                    </span>
                    <h2>{currentStepMeta.title}</h2>
                    <p>{currentStepMeta.description}</p>
                  </div>

                  <div className="form-progress">
                    <strong>{progressPercent}% Progress</strong>
                    <div className="progress">
                      <div style={{ width: `${progressPercent}%` }} />
                    </div>
                  </div>
                </div>

                <WizardSections
                  activeStep={activeStep}
                  record={record}
                  isEditing={isEditing}
                  errors={errors}
                  onChangeRecord={setRecord}
                  onNext={handleNextStep}
                  onPrev={handlePrevStep}
                  onGoStep={handleStepNavigation}
                  onSubmit={handleSubmit}
                  onUpdateStatus={(nextStatus) => {
                    if (record.id) {
                      handleStatusChange(record.id, nextStatus);
                    } else {
                      setRecord((prev) => ({ ...prev, status: nextStatus }));
                    }
                  }}
                  onPreviewPdf={() => openPdfPreview(record)}
                  onDownloadPdf={() => triggerPdfDownload(record)}
                  saving={saving}
                />

                {activeStep < 8 && (
                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn"
                      onClick={activeStep === 1 ? () => setView('dashboard') : handlePrevStep}
                    >
                      {activeStep === 1 ? 'Cancel' : 'Previous Section'}
                    </button>

                    <div className="row">
                      <button type="button" className="btn btn-gold" onClick={handleNextStep}>
                        <ClipboardCheck size={16} /> Validate &amp; Continue
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="footer">
        <div className="container row between">
          <div className="foot-brand">
            <strong>IAR Sub System</strong> &mdash; Internal Audit &amp; Review Portal
          </div>
          <div>
           
            <button
              type="button"
              style={{
                background: 'none',
                border: 0,
                color: 'var(--cyan)',
                cursor: 'pointer',
                font: 'inherit',
                padding: 0,
              }}
              onClick={startNewRequest}
            >
              <Plus size={13} style={{ verticalAlign: 'middle' }} /> New Audit Request
            </button>
          </div>
        </div>
      </footer>

      {/* Live PDF Preview Modal */}
      <PdfPreviewModal
        previewUrl={pdfModal.url}
        requestId={pdfModal.requestId}
        onDownload={() => pdfModal.targetRecord && triggerPdfDownload(pdfModal.targetRecord)}
        onClose={() => setPdfModal({ url: '', requestId: '', targetRecord: null })}
      />
    </div>
  );
}
