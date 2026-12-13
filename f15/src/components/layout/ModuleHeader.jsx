import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useForm15 } from '../../context/Form15Context';
import { FORM15_MODULES } from '../../constants/formModules';

export default function ModuleHeader() {
  const { activeStep, goToStep, moduleCompletionMap, bundle } = useForm15();
  const current = FORM15_MODULES[activeStep];
  const isComplete = Boolean(moduleCompletionMap[current.id]);

  return (
    <div className="reveal" style={{ marginBottom: '1.25rem' }}>
      <div className="steps no-print" aria-label="Step Progress">
        {FORM15_MODULES.map((mod, idx) => {
          const active = idx === activeStep;
          const done = Boolean(moduleCompletionMap[mod.id]);
          return (
            <button
              key={mod.id}
              type="button"
              className={`steps-btn ${active ? 'active' : ''} ${done ? 'done' : ''}`}
              onClick={() => goToStep(idx)}
            >
              {done && <CheckCircle2 size={12} />}
              <span>
                {mod.step}. {mod.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      <div className="glass" style={{ padding: '1.25rem 1.5rem' }}>
        <div className="row between">
          <div>
            <div className="eyebrow">
              Step {current.step} of {FORM15_MODULES.length} — Form 15 Annual Return
            </div>
            <h2 style={{ marginTop: '.25rem', marginBottom: '.25rem' }}>{current.title}</h2>
            <p style={{ margin: 0 }}>{current.description}</p>
          </div>
          <div className="row" style={{ gap: '.5rem' }}>
            {bundle.company?.companyName && (
              <span className="badge muted">{bundle.company.companyName}</span>
            )}
            <span className={`badge ${isComplete ? 'ok' : 'warn'}`}>
              {isComplete ? 'Section Complete' : 'Pending Completion'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
