import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FiEdit3,
  FiEye,
  FiFilePlus,
  FiFileText,
  FiPrinter,
  FiSearch,
  FiTrash2,
} from 'react-icons/fi';
import { Badge } from '../components/ui/Badge';
import { useEar } from '../hooks/useEarReport';
import { EarStatus } from '../types/ear';
import { formatDisplayDate } from '../utils/earHelpers';

const STATUS_OPTIONS: Array<'All' | EarStatus> = [
  'All',
  'Draft',
  'Submitted',
  'Reviewed',
  'Approved',
  'Rejected',
];

export const EarList: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { reports, masterData, loading, deleteReport, showFlash } = useEar();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(
    searchParams.get('status') || 'All'
  );
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [opinionFilter, setOpinionFilter] = useState<string>('All');

  useEffect(() => {
    setStatusFilter(searchParams.get('status') || 'All');
  }, [searchParams]);

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    if (value === 'All') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', value);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (yearFilter !== 'All' && r.financialYear !== yearFilter) return false;
      if (opinionFilter !== 'All' && r.auditOpinion !== opinionFilter) return false;
      if (!q) return true;
      return (
        r.earRef?.toLowerCase().includes(q) ||
        r.companyName?.toLowerCase().includes(q) ||
        r.clientName?.toLowerCase().includes(q) ||
        r.brNumber?.toLowerCase().includes(q) ||
        r.auditorName?.toLowerCase().includes(q)
      );
    });
  }, [reports, searchTerm, statusFilter, yearFilter, opinionFilter]);

  const handleDelete = async (id: string, earRef: string) => {
    if (!window.confirm(`Delete EAR report ${earRef}? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteReport(id);
    } catch (err) {
      showFlash('err', err instanceof Error ? err.message : 'Failed to delete report.');
    }
  };

  return (
    <div className="grid">
      <div className="page-heading">
        <div>
          <div className="eyebrow">External Audit Registry</div>
          <h1>EAR Reports</h1>
          <p>Filter, review, edit, and print External Audit Reports</p>
        </div>
        <Link to="/ear/new" className="btn btn-gold">
          <FiFilePlus aria-hidden="true" />
          <span>New EAR Report</span>
        </Link>
      </div>

      <section className="glass panel-card">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="earSearch">Search Reports</label>
            <div className="searchbar">
              <FiSearch aria-hidden="true" />
              <input
                id="earSearch"
                type="search"
                placeholder="Search by EAR Ref, Company, Client, BR No, or Auditor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="statusFilter">Submission Status</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="yearFilter">Financial Year</label>
            <select
              id="yearFilter"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              <option value="All">All Years</option>
              {masterData.financialYears.map((fy) => (
                <option key={fy} value={fy}>
                  {fy}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="opinionFilter">Audit Opinion</label>
            <select
              id="opinionFilter"
              value={opinionFilter}
              onChange={(e) => setOpinionFilter(e.target.value)}
            >
              <option value="All">All Opinions</option>
              {masterData.opinions.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="glass panel-card">
        {loading ? (
          <div className="empty-state">
            <div className="hint">Loading EAR reports...</div>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              <FiFileText />
            </div>
            <h3>No matching EAR reports found</h3>
            <p className="hint">Adjust your search filters or create a new External Audit Report.</p>
            <Link to="/ear/new" className="btn btn-gold btn-sm">
              <FiFilePlus aria-hidden="true" />
              <span>New EAR Report</span>
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>EAR Ref</th>
                  <th>Company</th>
                  <th>BR No</th>
                  <th>Financial Year</th>
                  <th>Auditor</th>
                  <th>Opinion</th>
                  <th>Report Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <strong>{report.earRef}</strong>
                    </td>
                    <td>
                      <div>{report.companyName}</div>
                      <small className="table-sub">{report.clientName}</small>
                    </td>
                    <td>{report.brNumber}</td>
                    <td>{report.financialYear}</td>
                    <td>{report.auditorName}</td>
                    <td>{report.auditOpinion}</td>
                    <td>{formatDisplayDate(report.reportDate)}</td>
                    <td>
                      <Badge status={report.status} />
                    </td>
                    <td>
                      <div className="table-actions row">
                        <Link
                          to={`/ear/${report.id}/view`}
                          className="icon-btn"
                          title="View"
                          aria-label={`View ${report.earRef}`}
                        >
                          <FiEye />
                        </Link>
                        <Link
                          to={`/ear/${report.id}/edit`}
                          className="icon-btn"
                          title="Edit"
                          aria-label={`Edit ${report.earRef}`}
                        >
                          <FiEdit3 />
                        </Link>
                        <Link
                          to={`/ear/${report.id}/print`}
                          className="icon-btn"
                          title="Print"
                          aria-label={`Print ${report.earRef}`}
                        >
                          <FiPrinter />
                        </Link>
                        {report.id ? (
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete"
                            aria-label={`Delete ${report.earRef}`}
                            onClick={() => handleDelete(report.id!, report.earRef)}
                          >
                            <FiTrash2 />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
