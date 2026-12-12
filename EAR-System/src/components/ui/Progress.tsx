import React from 'react';

interface ProgressProps {
  currentStep: number;
  totalSteps: number;
}

export const Progress: React.FC<ProgressProps> = ({ currentStep, totalSteps }) => {
  const safeTotal = Math.max(1, totalSteps);
  const clamped = Math.min(Math.max(1, currentStep), safeTotal);
  const percent = Math.round((clamped / safeTotal) * 100);

  return (
    <div className="form-progress">
      <strong>
        Step {clamped} / {safeTotal} ({percent}%)
      </strong>
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};
