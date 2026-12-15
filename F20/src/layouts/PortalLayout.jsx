import { Link, Outlet, useLocation } from "react-router-dom";
import useF20User from "../hooks/useF20User.js";
import { f20NavItem, f20SubNavItems } from "../module.jsx";

export default function PortalLayout() {
  const user = useF20User();
  const location = useLocation();

  return (
    <div className="f20-shell min-vh-100 d-flex flex-column">

      <nav className="navbar f20-topbar px-4 py-3">
        <Link
          className="navbar-brand fw-semibold text-white"
          to={f20NavItem.path}
        >
          <span className="text-warning me-2">SCBC</span>
          <span>F20 Dashboard</span>
        </Link>
      </nav>

      <div className="container-fluid flex-grow-1">
        <div className="row min-vh-100">

          <aside className="col-md-3 col-lg-2 f20-sidebar py-4">

            <div className="text-uppercase text-secondary small fw-semibold px-3 mb-3">
              F20 MODULE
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
                          location.pathname === item.path
                            ? " active"
                            : ""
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
