import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITFA } from '../context/ITFAContext';
import { DEFAULT_ASSESSMENT_YEARS } from '../utils/constants';

export default function Topbar({ onToggleSidebar }) {
  const navigate = useNavigate();
  const {
    settings,
    selectedAssessmentYear,
    setSelectedAssessmentYear,
    workingAsStaff,
    unreadNotificationsCount,
  } = useITFA();

  const years = settings?.assessmentYears?.length
    ? settings.assessmentYears
    : DEFAULT_ASSESSMENT_YEARS;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="menu-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle Navigation Sidebar"
          >
            <i className="bi bi-list fs-5" />
          </button>

          <Link to="/" className="brand">
            <div className="brand-mark">ITFA</div>
            <div className="brand-text">
              <strong>
                {settings?.applicationTitle || 'ITFA – Individual Income Tax Filing Annual'}
              </strong>
              <small>{settings?.divisionLabel || 'INCOME TAX DIVISION'}</small>
            </div>
          </Link>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <label htmlFor="headerYearSelect" className="small muted d-none d-md-inline mb-0">
              Year:
            </label>
            <select
              id="headerYearSelect"
              value={selectedAssessmentYear}
              onChange={(e) => setSelectedAssessmentYear(e.target.value)}
              style={{ width: 'auto', minWidth: 132, padding: '0.4rem 0.7rem' }}
              aria-label="Assessment Year Selector"
            >
              <option value="ALL">All Years</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-itfa btn-gold btn-sm-itfa"
            onClick={() => navigate('/filings/new')}
          >
            <i className="bi bi-plus-circle" /> New ITFA Filing
          </button>

          <Link
            to="/profile"
            className="btn-itfa btn-sm-itfa d-none d-sm-inline-flex"
            title="Active Working As Staff Identity"
          >
            <i className="bi bi-person-badge text-info" />
            <span>
              {workingAsStaff
                ? `${workingAsStaff.fullName}`
                : 'No Staff Selected'}
            </span>
          </Link>

          <Link
            to="/notifications"
            className="btn-itfa btn-sm-itfa position-relative"
            aria-label="Notifications"
            title="ITFA Notifications"
          >
            <i className="bi bi-bell" />
            {unreadNotificationsCount > 0 && (
              <span className="pill ms-1">{unreadNotificationsCount}</span>
            )}
          </Link>

          <Link
            to="/profile"
            className="btn-itfa btn-sm-itfa"
            aria-label="My Profile"
            title="My Profile"
          >
            <i className="bi bi-person-circle" />
          </Link>
        </div>
      </div>
    </header>
  );
}
