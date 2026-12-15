import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReportView } from '../components/ear/ReportView';
import { useEarReport } from '../hooks/useEarReport';

export const EarPrint: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { report, reportLoading, reportError } = useEarReport(id);

  if (reportLoading) {
    return (
      <main className="container">
        <div className="glass panel-card empty-state">
          <div className="hint">Preparing printable EAR report...</div>
        </div>
      </main>
    );
  }

  if (reportError || !report) {
    return (
      <main className="container">
        <div className="glass panel-card empty-state">
          <h3>Report Unavailable</h3>
          <p className="err">{reportError || 'External Audit Report could not be found.'}</p>
          <Link to="/ear" className="btn btn-sm">
            Back to EAR Reports
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <ReportView report={report} mode="print" />
    </main>
  );
};
