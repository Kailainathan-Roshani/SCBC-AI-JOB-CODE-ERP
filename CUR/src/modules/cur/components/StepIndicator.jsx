import { STEPS } from '../constants.js';

export default function StepIndicator({
  current,
  completed = [],
  allowJumpAll = false,
  onSelect,
}) {
  const pct = Math.round((current / STEPS.length) * 100);

  return (
    <div className="mb-4">
      <div className="progress mb-3" style={{ height: 6 }}>
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="nav nav-pills flex-nowrap overflow-auto gap-1">
        {STEPS.map((s) => {
          const isCompleted = completed.includes(s.n);
          const reachable = allowJumpAll || s.n <= current || isCompleted;
          return (
            <li className="nav-item" key={s.n}>
              <button
                type="button"
                className={`nav-link text-nowrap${
                  s.n === current ? ' active' : isCompleted ? ' text-success' : ''
                }`}
                disabled={!reachable}
                onClick={() => onSelect?.(s.n)}
              >
                {s.n}. {s.title}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
