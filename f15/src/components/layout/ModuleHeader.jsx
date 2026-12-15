import React from 'react';
import { useForm15 } from '../../context/Form15Context';
import { FORM15_MODULES } from '../../constants/formModules';

export default function ModuleHeader() {
  const { activeStep, moduleCompletionMap, bundle } = useForm15();
  const current = FORM15_MODULES[activeStep];
  const isComplete = Boolean(moduleCompletionMap[current.id]);

  return (
    <div className="reveal" style={{ marginBottom: '1.25rem' }}>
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
