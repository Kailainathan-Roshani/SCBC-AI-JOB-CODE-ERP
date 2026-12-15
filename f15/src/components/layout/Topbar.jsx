import React from 'react';
import { FileText, FolderOpen, PlusCircle, Save, Menu } from 'lucide-react';
import { useForm15 } from '../../context/Form15Context';
import { FORM15_MODULES } from '../../constants/formModules';

export default function Topbar() {
  const {
    activeStep,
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

        <div className="brand">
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
        </div>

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
