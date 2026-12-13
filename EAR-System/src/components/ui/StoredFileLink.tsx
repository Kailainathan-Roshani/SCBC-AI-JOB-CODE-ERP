import React from 'react';
import { openStoredFile } from '../../utils/earHelpers';

interface StoredFileLinkProps {
  url: string;
  className?: string;
  children: React.ReactNode;
}

export const StoredFileLink: React.FC<StoredFileLinkProps> = ({ url, className, children }) => (
  <a
    href={url.startsWith('http') ? url : '#'}
    className={className}
    onClick={(e) => {
      e.preventDefault();
      void openStoredFile(url);
    }}
  >
    {children}
  </a>
);
