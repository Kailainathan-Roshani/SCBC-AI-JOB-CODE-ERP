import React from 'react';
import { EarStatus } from '../../types/ear';
import { getStatusBadgeClass } from '../../utils/earHelpers';

interface BadgeProps {
  status: EarStatus;
}

export const Badge: React.FC<BadgeProps> = ({ status }) => {
  return <span className={getStatusBadgeClass(status)}>{status}</span>;
};
