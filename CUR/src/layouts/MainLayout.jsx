import { Link, Outlet, useLocation } from "react-router-dom";
import { curNavItem, curSubNavItems } from "../modules/cur/index.jsx";
import useCURUser from "../modules/cur/hooks/useCURUser.js";

export default function MainLayout() {
  const user = useCURUser();
  const location = useLocation();

  const visibleNav = user?.role
    ? curSubNavItems.filter((item) => item.roles.includes(user.role))
    : curSubNavItems;

  return (
    <div className="cur-shell min-vh-100 d-flex flex-column">
      <nav className="navbar navbar-expand-lg cur-topbar px-3 py-2">
        <Link
          className="navbar-brand fw-semibold d-flex align-items-center gap-2"
          to={curNavItem.path}
        >
          <span className="badge bg-warning text-dark">SCBC</span>
          <span className="badge bg-info-subtle text-info-emphasis border border-info-subtle">
            {curNavItem.code} · {curNavItem.label}
          </span>
        </Link>

        {user?.role && (
          <div className="ms-auto">
            <span className="badge bg-secondary text-uppercase">
              {user.role}
            </span>
          </div>
        )}
      </nav>

      <div className="container-fluid flex-grow-1">
        <div className="row min-vh-100">
          <aside className="col-md-3 col-lg-2 cur-sidebar py-3">
            <div className="text-uppercase text-muted small fw-semibold px-2 mb-2">
              {curNavItem.code} Navigation
            </div>

            <ul className="nav nav-pills flex-column gap-1">
              {visibleNav.map((item) => {
                const active = location.pathname === item.path;

                return (
                  <li className="nav-item" key={item.path}>
                    <Link
                      to={item.path}
                      className={`nav-link${active ? " active" : ""}`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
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
