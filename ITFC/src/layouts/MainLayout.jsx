import React, { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  FilePlus2,
  ClipboardCheck,
  Activity,
  BarChart3,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/applications", label: "Applications", icon: FileText },
  { to: "/applications/new", label: "New Application", icon: FilePlus2 },
  { to: "/review", label: "Admin Review & RAMIS", icon: ClipboardCheck },
  { to: "/activity", label: "Activity History", icon: Activity },
  { to: "/reports", label: "Reports", icon: BarChart3 },
];

function getPageTitle(pathname) {
  if (pathname === "/") return "ITFC Dashboard";
  if (pathname === "/applications") return "ITFC Applications";
  if (pathname === "/applications/new") return "New ITFC Application";

  if (/^\/applications\/[^/]+\/edit$/.test(pathname))
    return "Edit / Resubmit Application";

  if (/^\/applications\/[^/]+$/.test(pathname)) return "Application Details";

  if (pathname.startsWith("/review")) return "Admin Review & RAMIS Tracking";

  if (pathname === "/activity") return "Activity & Audit History";
  if (pathname === "/reports") return "Operational Reports";

  return "ITFC Module";
}

export default function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="scbc-shell">
      <div
        className={`scbc-sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`scbc-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="scbc-sidebar-brand">
          <div className="scbc-brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 18V6L12 3L20 6V18L12 21L4 18Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M8.5 11.5L11 14L15.8 9.2"
                stroke="#22D3EE"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="flex-grow-1 min-w-0">
            <div className="scbc-brand-title text-truncate">SCBC ITFC</div>

            <div className="scbc-brand-subtitle text-truncate">
              Income Tax File Creation
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-scbc-outline d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="scbc-sidebar-nav" aria-label="ITFC Navigation">
          <div className="scbc-nav-section-label">ITFC Workspace</div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `scbc-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="scbc-main">
        <header className="scbc-topbar">
          <div className="d-flex align-items-center gap-3 min-w-0">
            <button
              type="button"
              className="btn btn-sm btn-scbc-outline d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0">
              <h1 className="h6 mb-0 fw-bold text-truncate">{pageTitle}</h1>

              <div className="small text-scbc-muted d-none d-sm-block">
                SCBC Income Tax Division
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Link
              to="/applications/new"
              className="btn btn-sm btn-scbc-gold d-inline-flex align-items-center gap-1"
            >
              <FilePlus2 size={15} />
              <span>New Application</span>
            </Link>
          </div>
        </header>

        <main className="scbc-content">{children}</main>
      </div>
    </div>
  );
}
