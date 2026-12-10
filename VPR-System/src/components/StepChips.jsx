import { FiCheck } from 'react-icons/fi';

export default function StepChips({ sections, currentStep, completedSteps, onSelect }) {
  return (
    <div className="step-scroll">
      <div className="step-chips" role="tablist" aria-label="VPR form sections">
        {sections.map((sec, idx) => {
          const isActive = idx === currentStep;
          const isDone = completedSteps.includes(idx) && !isActive;
          return (
            <button
              key={sec.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`step-chip${isActive ? ' active' : ''}${isDone ? ' done' : ''}`}
              onClick={() => onSelect(idx)}
            >
              {isDone && <FiCheck size={13} />}
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
