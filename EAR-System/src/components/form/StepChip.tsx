import React from 'react';
import { FiCheck } from 'react-icons/fi';

interface StepChipProps {
  stepNumber: number;
  title: string;
  active: boolean;
  completed: boolean;
  hasError?: boolean;
  onClick: () => void;
}

export const StepChip: React.FC<StepChipProps> = ({
  stepNumber,
  title,
  active,
  completed,
  hasError,
  onClick,
}) => {
  const classes = ['step-chip'];
  if (active) classes.push('active');
  if (completed && !active) classes.push('done');

  return (
    <button
      type="button"
      className={classes.join(' ')}
      aria-current={active ? 'step' : undefined}
      data-error={hasError ? 'true' : 'false'}
      onClick={onClick}
    >
      {completed && !active ? <FiCheck aria-hidden="true" /> : `${stepNumber}.`} {title}
    </button>
  );
};
