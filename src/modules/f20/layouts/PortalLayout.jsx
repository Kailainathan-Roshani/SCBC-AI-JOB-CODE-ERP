import { Link, Outlet, useLocation } from "react-router-dom";
import useF20User from "../hooks/useF20User.js";
import { f20NavItem, f20SubNavItems } from "../module.jsx";

export default function PortalLayout() {
  const user = useF20User();
  const location = useLocation();

  return (
    <div className="f20-shell min-vh-100 d-flex flex-column">
      <nav className="navbar navbar-expand-lg f20-topbar px-3 py-2">
        <Link
          className="navbar-brand fw-semibold d-flex align-items-center gap-2"
          to={f20NavItem.path}
        >
          <span className="badge bg-warning text-dark">SCBC</span>
          <span>Unified 35-Module Portal</span>
          <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
            F20 Module
          </span>
        </Link>

        {user && (
          <div className="ms-auto d-flex align-items-center gap-2 small text-light">
            <span>{user.name}</span>
            <span className="badge bg-secondary text-uppercase">
              {user.role}
            </span>
          </div>
        )}
      </nav>

      <div className="container-fluid flex-grow-1">
        <div className="row min-vh-100">
          <aside className="col-md-3 col-lg-2 f20-sidebar py-3">
            <div className="text-uppercase text-muted small fw-semibold px-2 mb-2">
              F20 Navigation
            </div>

            <ul className="nav nav-pills flex-column gap-1">
              {user &&
                f20SubNavItems
                  .filter((item) => item.roles.includes(user.role))
                  .map((item) => (
                    <li className="nav-item" key={item.path}>
                      <Link
                        to={item.path}
                        className={`nav-link${
                          location.pathname === item.path ? " active" : ""
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
            </ul>
          </aside>

          <main className="col-md-9 col-lg-10 py-3">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
