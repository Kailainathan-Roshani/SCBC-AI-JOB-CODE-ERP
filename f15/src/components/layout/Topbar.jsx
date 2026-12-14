import React from 'react';
import { FileText, FolderOpen, LayoutDashboard, PlusCircle, Save, Menu } from 'lucide-react';
import { useForm15 } from '../../context/Form15Context';
import { FORM15_MODULES } from '../../constants/formModules';

export default function Topbar() {
  const {
    activeView,
    openDashboard,
    activeStep,
    goToStep,
    bundle,
    applicationsList,
    saving,
    saveCurrentDraft,
    startNewApplication,
    setSavedFilingsOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useForm15();

  const currentModule = FORM15_MODULES[activeStep];
  const companyLabel = bundle.company?.companyName || bundle.application?.companyName || 'New Annual Return';
  const refLabel = bundle.application?.referenceNumber || 'Unsaved Draft';

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          type="button"
          className="menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle module navigation"
        >
          <Menu size={18} />
        </button>

        <button
          type="button"
          className="brand brand-btn"
          onClick={() => goToStep(0)}
          title="Go to Company Details"
        >
          <span
            className="card-icon"
            style={{ width: 36, height: 36, marginBottom: 0, borderRadius: 10 }}
          >
            <FileText size={18} />
          </span>
          <span className="brand-text">
            <strong>FORM 15</strong>
            <small>Annual Return System</small>
          </span>
        </button>

        <nav className={`nav ${mobileMenuOpen ? 'open' : ''}`} style={{ marginLeft: '.6rem' }}>
          <button
            type="button"
            className={`nav-btn ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={openDashboard}
          >
            <LayoutDashboard size={15} />
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'form' && activeStep === 0 ? 'active' : ''}`}
            onClick={() => goToStep(0)}
          >
            Company Details
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'form' && activeStep === 9 ? 'active' : ''}`}
            onClick={() => goToStep(9)}
          >
            Review &amp; Submit
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'form' && activeStep === 10 ? 'active' : ''}`}
            onClick={() => goToStep(10)}
          >
            Payment
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'form' && activeStep === 11 ? 'active' : ''}`}
            onClick={() => goToStep(11)}
          >
            Confirmation
          </button>
        </nav>

        <div className="row right" style={{ gap: '.55rem' }}>
          <span className="badge cyan" title={companyLabel}>
            {refLabel}
          </span>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSavedFilingsOpen(true)}
          >
            <FolderOpen size={15} />
            Filings ({applicationsList.length})
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={startNewApplication}
          >
            <PlusCircle size={15} />
            New Return
          </button>

          <button
            type="button"
            className="btn btn-gold btn-sm"
            disabled={saving}
            onClick={() => saveCurrentDraft(currentModule.id)}
          >
            {saving ? <span className="spinner" /> : <Save size={15} />}
            Save Draft
          </button>
        </div>
      </div>
    </header>
  );
}
