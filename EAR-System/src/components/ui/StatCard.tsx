import React from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  accent?: 'gold' | 'cyan' | 'green';
  icon: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  hint,
  accent = 'gold',
  icon,
}) => {
  return (
    <div className="stat-card glass reveal">
      <div className={`stat-icon ${accent}`} aria-hidden="true">
        {icon}
      </div>
      <div>
        <div className="eyebrow">{label}</div>
        <div className="stat">
          {value}
          {hint ? <small>{hint}</small> : null}
        </div>
      </div>
    </div>
  );
};
