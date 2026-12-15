import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReportView } from '../components/ear/ReportView';
import { useEarReport } from '../hooks/useEarReport';

export const EarView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { report, reportLoading, reportError } = useEarReport(id);

  if (reportLoading) {
    return (
      <div className="glass panel-card empty-state">
        <div className="hint">Loading External Audit Report...</div>
      </div>
    );
  }

  if (reportError || !report) {
    return (
      <div className="glass panel-card empty-state">
        <h3>Report Unavailable</h3>
        <p className="err">{reportError || 'External Audit Report could not be found.'}</p>
        <Link to="/ear" className="btn btn-sm">
          Back to EAR Reports
        </Link>
      </div>
    );
  }

  return <ReportView report={report} mode="view" />;
};
