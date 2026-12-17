import React from 'react';
import { FileText, FolderOpen, Menu, PlusCircle } from 'lucide-react';
import { useForm06 } from '../../context/Form06Context';

export default function Topbar() {
  const {
    bundle,
    applications,
    mobileMenuOpen,
    setMobileMenuOpen,
    setFilingsOpen,
    startNewNotice,
  } = useForm06();

  const reference = bundle.application?.referenceNumber || 'New Notice';

  return (
    <header className="topbar">
      <div className="container">
        <button
          type="button"
          className="menu-btn"
          aria-label="Toggle navigation"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <Menu size={18} />
        </button>

        <div className="brand">
          <span className="card-icon" style={{ width: 36, height: 36, marginBottom: 0, borderRadius: 10 }}>
            <FileText size={18} />
          </span>
          <span className="brand-text">
            <strong>FORM 06 – Notice of Issue of Shares</strong>
          </span>
        </div>

        <div className="row right">
          <span className="badge cyan">{reference}</span>
          <button type="button" className="btn btn-sm" onClick={() => setFilingsOpen(true)}>
            <FolderOpen size={15} />
            Notices ({applications.length})
          </button>
          <button type="button" className="btn btn-sm" onClick={startNewNotice}>
            <PlusCircle size={15} />
            New Notice
          </button>
        </div>
      </div>
    </header>
  );
}
