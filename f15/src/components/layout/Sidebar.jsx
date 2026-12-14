import React from 'react';
import { Check, LayoutDashboard } from 'lucide-react';
import { useForm15 } from '../../context/Form15Context';
import { FORM15_MODULES } from '../../constants/formModules';

export default function Sidebar() {
  const {
    activeView,
    openDashboard,
    activeStep,
    goToStep,
    moduleCompletionMap,
    completedCount,
    progressPercent,
    bundle,
    mobileMenuOpen,
  } = useForm15();

  const statusText = bundle.application?.status || 'Draft';

  return (
    <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Form 15 Sections">
      <div className="side-title">Form 15 Filing Workflow</div>

      <div style={{ padding: '.4rem .8rem .9rem' }}>
        <div className="row between" style={{ fontSize: '.78rem', marginBottom: '.45rem' }}>
          <span className="muted">Completion</span>
          <span className="pill">{progressPercent}%</span>
        </div>
        <div className="progress" aria-label={`Form progress ${progressPercent}%`}>
          <div style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="row between" style={{ marginTop: '.45rem', fontSize: '.75rem' }}>
          <span className="muted">
            {completedCount} of {FORM15_MODULES.length} sections
          </span>
          <span className="badge gold">{statusText}</span>
        </div>
      </div>

      <div className="label">Overview</div>
      <button
        type="button"
        className={`sidebar-step ${activeView === 'dashboard' ? 'active' : ''}`}
        onClick={openDashboard}
      >
        <span className="sidebar-step-left">
          <span className="sidebar-step-num">
            <LayoutDashboard size={12} />
          </span>
          <span className="sidebar-step-title">Dashboard</span>
        </span>
      </button>

      <div className="label">Statutory Sections</div>
      {FORM15_MODULES.slice(0, 9).map((mod, idx) => {
        const isActive = activeView === 'form' && activeStep === idx;
        const isDone = Boolean(moduleCompletionMap[mod.id]);
        return (
          <button
            key={mod.id}
            type="button"
            className={`sidebar-step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
            onClick={() => goToStep(idx)}
          >
            <span className="sidebar-step-left">
              <span className="sidebar-step-num">
                {isDone ? <Check size={12} strokeWidth={3} /> : mod.step}
              </span>
              <span className="sidebar-step-title">{mod.title}</span>
            </span>
          </button>
        );
      })}

      <div className="label">Filing &amp; Settlement</div>
      {FORM15_MODULES.slice(9).map((mod, offset) => {
        const idx = offset + 9;
        const isActive = activeView === 'form' && activeStep === idx;
        const isDone = Boolean(moduleCompletionMap[mod.id]);
        return (
          <button
            key={mod.id}
            type="button"
            className={`sidebar-step ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
            onClick={() => goToStep(idx)}
          >
            <span className="sidebar-step-left">
              <span className="sidebar-step-num">
                {isDone ? <Check size={12} strokeWidth={3} /> : mod.step}
              </span>
              <span className="sidebar-step-title">{mod.title}</span>
            </span>
          </button>
        );
      })}
    </aside>
  );
}
