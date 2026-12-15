import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  ClipboardCheck,
  Database,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  Menu,
  X,
} from 'lucide-react';
import { SECTIONS, createNewSarReport } from './constants/sarConstants';
import { isFirebaseConfigured } from './firebase/config';
import {
  createSarReport,
  deleteSarReport,
  subscribeSarReports,
  updateSarReport,
  updateSarStatus,
} from './services/sarService';
import DashboardView from './components/DashboardView';
import WizardSections from './components/WizardSections';
import PdfPreviewModal from './components/PdfPreviewModal';

const SECTION_ICONS = [
  Building2,
  FilePlus2,
  ListChecks,
  AlertTriangle,
  CheckSquare,
  FileCheck2,
  FolderOpen,
  ClipboardCheck,
];

export default function App() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connectionState, setConnectionState] = useState({
    connected: false,
    mode: isFirebaseConfigured ? 'connecting' : 'demo',
  });

  const [view, setView] = useState('dashboard'); // 'dashboard' | 'wizard'
  const [activeStep, setActiveStep] = useState(0);
  const [draftReport, setDraftReport] = useState(() => createNewSarReport());
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewReport, setPreviewReport] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [flashes, setFlashes] = useState([]);

  const addFlash = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setFlashes((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setFlashes((prev) => prev.filter((f) => f.id !== id));
    }, 4500);
  };

  useEffect(() => {
    const unsubscribe = subscribeSarReports(
      (list) => {
        setReports(list);
        setLoading(false);
      },
      (status) => {
        setConnectionState(status);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleStartNew = (stepIndex = 0) => {
    setDraftReport(createNewSarReport());
    setIsEditing(false);
    setActiveStep(stepIndex);
    setView('wizard');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditReport = (report, stepIndex = 0) => {
    setDraftReport(JSON.parse(JSON.stringify(report)));
    setIsEditing(true);
    setActiveStep(stepIndex);
    setView('wizard');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDashboard = () => {
    setView('dashboard');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSidebarSectionClick = (stepIndex) => {
    if (view !== 'wizard') {
      handleStartNew(stepIndex);
      return;
    }
    setActiveStep(stepIndex);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveReport = async (reportData) => {
    setSaving(true);
    try {
      if (isEditing && reportData.id) {
        await updateSarReport(reportData.id, reportData);
        addFlash(
          `Updated Society Audit Report ${reportData.auditRequest.requestId}.`,
          'success'
        );
      } else {
        await createSarReport(reportData);
        addFlash(
          `Submitted ${reportData.auditRequest.requestId} with Pending status.`,
          'success'
        );
      }
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      addFlash(`Could not save report: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, nextStatus, requestId) => {
    try {
      await updateSarStatus(id, nextStatus);
      addFlash(`Status for ${requestId || 'report'} updated to ${nextStatus}.`, 'success');
    } catch (err) {
      addFlash(`Failed to update status: ${err.message}`, 'error');
    }
  };

  const handleDeleteReport = async (id, requestId) => {
    try {
      await deleteSarReport(id);
      addFlash(`Deleted ${requestId || 'audit report'}.`, 'info');
    } catch (err) {
      addFlash(`Failed to delete report: ${err.message}`, 'error');
    }
  };

  const isFirestoreOnline = connectionState.connected && connectionState.mode === 'firestore';

  return (
    <div className="app-frame">
      {/* Sticky Topbar */}
      <header className="topbar">
        <div className="container">
          <a
            href="#dashboard"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDashboard();
            }}
          >
            <span className="brand-mark">SAR</span>
            <span className="brand-text">
              <strong>Society Audit Report Portal</strong>
              <small>SAR Sub System</small>
            </span>
          </a>

          <nav className={`nav ${mobileMenuOpen ? 'open' : ''}`} aria-label="Primary Navigation">
            <a
              href="#dashboard"
              className={view === 'dashboard' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                handleOpenDashboard();
              }}
            >
              Dashboard
            </a>
            <a
              href="#new-sar"
              className={view === 'wizard' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                handleStartNew(0);
              }}
            >
              New Audit Request
            </a>
          </nav>

         

          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Flash Toast Stack */}
      {flashes.length > 0 && (
        <div className="flash-wrap" role="status" aria-live="polite">
          {flashes.map((f) => (
            <div key={f.id} className={`flash ${f.type}`}>
              <span>{f.message}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setFlashes((prev) => prev.filter((x) => x.id !== f.id))}
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Portal Layout: Left Sidebar + Main Area */}
      <div className="portal">
        <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
          <div className="side-title">Report Sections</div>

          <a
            href="#dashboard"
            className={view === 'dashboard' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              handleOpenDashboard();
            }}
          >
            <span>
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </span>
            <span className="pill">{reports.length}</span>
          </a>

          <div className="label">Audit Workflow</div>
          {SECTIONS.map((sec, idx) => {
            const Icon = SECTION_ICONS[idx] || FileText;
            const isActive = view === 'wizard' && activeStep === idx;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={isActive ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  handleSidebarSectionClick(idx);
                }}
              >
                <span>
                  <Icon size={15} />
                  <span>{sec.sidebarLabel}</span>
                </span>
              </a>
            );
          })}

        
        </aside>

        <main className="main">
         

          {view === 'dashboard' ? (
            <DashboardView
              reports={reports}
              loading={loading}
              onNewReport={() => handleStartNew(0)}
              onEditReport={(r) => handleEditReport(r, 0)}
              onStatusChange={handleStatusChange}
              onDeleteReport={handleDeleteReport}
              onPreviewPdf={(r) => setPreviewReport(r)}
            />
          ) : (
            <WizardSections
              report={draftReport}
              setReport={setDraftReport}
              activeStep={activeStep}
              setActiveStep={setActiveStep}
              isEditing={isEditing}
              saving={saving}
              onSave={handleSaveReport}
              onCancel={handleOpenDashboard}
              onPreviewPdf={(r) => setPreviewReport(r)}
              onFlash={addFlash}
            />
          )}
        </main>
      </div>

      <footer className="footer">
        <div className="container row between">
          <span>
            <strong>Society Audit Report Portal</strong> &mdash; 
          </span>
         
        </div>
      </footer>

      {previewReport && (
        <PdfPreviewModal report={previewReport} onClose={() => setPreviewReport(null)} />
      )}
    </div>
  );
}
