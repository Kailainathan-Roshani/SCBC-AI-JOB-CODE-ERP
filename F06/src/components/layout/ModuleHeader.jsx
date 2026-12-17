import React from 'react';
import { FORM06_MODULES } from '../../constants/formModules';
import { useForm06 } from '../../context/Form06Context';

export default function ModuleHeader() {
  const { activeStep, completion, bundle, goToStep } = useForm06();
  if (activeStep === -1) {
    return (
      <div className="reveal no-print" style={{ marginBottom: '1.25rem' }}>
        <div className="glass" style={{ padding: '1.25rem 1.5rem' }}>
          <div className="eyebrow">FORM 06 – Notice of Issue of Shares</div>
          <h2 style={{ margin: '.25rem 0' }}>Dashboard</h2>
        </div>
      </div>
    );
  }
  const current = FORM06_MODULES[activeStep];
  const complete = Boolean(completion[current.id]);

  return (
    <div className="reveal no-print" style={{ marginBottom: '1.25rem' }}>
      <div className="steps" aria-label="Form 06 steps">
        {FORM06_MODULES.map((mod, index) => (
          <a
            key={mod.id}
            href={`#${mod.id}`}
            className={`${activeStep === index ? 'active' : ''} ${completion[mod.id] ? 'done' : ''}`}
            onClick={(event) => {
              event.preventDefault();
              goToStep(index);
            }}
          >
            {mod.step}. {mod.shortTitle}
          </a>
        ))}
      </div>
      <div className="glass" style={{ padding: '1.25rem 1.5rem' }}>
        <div className="row between">
          <div>
            <div className="eyebrow">FORM 06 – Notice of Issue of Shares · Step {current.step} of {FORM06_MODULES.length}</div>
            <h2 style={{ marginTop: '.25rem', marginBottom: '.25rem' }}>{current.title}</h2>
            <p style={{ margin: 0 }}>{current.description}</p>
          </div>
          <div className="row">
            {bundle.company?.companyName && <span className="badge muted">{bundle.company.companyName}</span>}
            <span className={`badge ${complete ? 'ok' : 'warn'}`}>
              {complete ? 'Section Complete' : 'Pending Completion'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
