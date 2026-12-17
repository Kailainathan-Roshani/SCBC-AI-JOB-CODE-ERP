import React from 'react';
import { FORM06_MODULES } from '../../constants/formModules';
import { useForm06 } from '../../context/Form06Context';
import { LayoutDashboard } from 'lucide-react';

export default function Sidebar() {
  const {
    activeStep,
    goToStep,
    completion,
    completedCount,
    progressPercent,
    bundle,
    mobileMenuOpen,
  } = useForm06();

  const status = bundle.application?.status || 'Draft';

  return (
    <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="Form 06 sections">
      <div className="side-title">Form 06 Notice</div>
      <div style={{ padding: '.4rem .8rem .9rem' }}>
        <div className="row between" style={{ fontSize: '.78rem', marginBottom: '.45rem' }}>
          <span className="muted">Completion</span>
          <span className="pill">{progressPercent}%</span>
        </div>
        <div className="progress" aria-label={`Form progress ${progressPercent} percent`}>
          <div style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="row between" style={{ marginTop: '.45rem', fontSize: '.75rem' }}>
          <span className="muted">{completedCount} of {FORM06_MODULES.length} sections</span>
          <span className={`badge ${status === 'Submitted' ? 'ok' : 'gold'}`}>{status}</span>
        </div>
      </div>

      <div className="label">Navigation</div>
      <a
        href="#dashboard"
        className={activeStep === -1 ? 'active' : ''}
        onClick={(event) => {
          event.preventDefault();
          goToStep(-1);
        }}
      >
        <span><LayoutDashboard size={14} style={{ marginRight: '.45rem' }} />Dashboard</span>
      </a>

      <div className="label">Filing sections</div>
      {FORM06_MODULES.map((mod, index) => {
        const done = Boolean(completion[mod.id]);
        const active = activeStep === index;
        return (
          <a
            key={mod.id}
            href={`#${mod.id}`}
            className={`${active ? 'active' : ''} ${done ? 'done' : ''}`}
            onClick={(event) => {
              event.preventDefault();
              goToStep(index);
            }}
          >
            <span>{mod.step}. {mod.title}</span>
            {done ? <span className="pill">OK</span> : null}
          </a>
        );
      })}
    </aside>
  );
}
