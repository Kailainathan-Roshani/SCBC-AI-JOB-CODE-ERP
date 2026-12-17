import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { FORM13_STEPS } from "../utils/form13Validation.js";

function SidebarIcon({ name }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "company-details":
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01" />
        </svg>
      );
    case "address-change":
      return (
        <svg {...props}>
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case "director-secretary":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <polyline points="17 11 19 13 23 9" />
        </svg>
      );
    case "presenter":
      return (
        <svg {...props}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "documents":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case "review-submit":
      return (
        <svg {...props}>
          <polyline points="9 11 12 14 22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    default:
      return (
        <svg {...props} className="side-note-icon">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
  }
}

export default function Sidebar({
  activeItem,
  onSelectSection,
  isOpen = false,
  onClose,
}) {
  const { id } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const currentKey = (() => {
    if (activeItem) return activeItem;
    if (!id || location.pathname.endsWith("/view")) return "form13-dashboard";
    const stepKey = searchParams.get("step") || "company-details";
    return `form13-${stepKey}`;
  })();

  return (
    <aside
      className={`sidebar${isOpen ? " open" : ""}`}
      aria-label="Form 13 Navigation"
    >
      <div className="side-title">Form 13 Sections</div>
      <nav aria-label="Form 13 navigation">
        <Link
          to="/"
          className={`form13-side-link${
            currentKey === "form13-dashboard" ? " active" : ""
          }`}
          onClick={onClose}
        >
          <span>
            <SidebarIcon name="dashboard" />
            <span>Dashboard</span>
          </span>
        </Link>

        {FORM13_STEPS.map((step) => {
          const itemKey = `form13-${step.key}`;
          const isActive = currentKey === itemKey;
          const target = id ? `/form13/${id}?step=${step.key}` : null;

          if (!target) {
            return (
              <a
                key={itemKey}
                href="#select-form13"
                className={`form13-side-link${isActive ? " active" : ""}`}
                aria-disabled="true"
                onClick={(e) => e.preventDefault()}
              >
                <span>
                  <SidebarIcon name={step.key} />
                  <span>{step.label}</span>
                </span>
              </a>
            );
          }

          return (
            <Link
              key={itemKey}
              to={target}
              className={`form13-side-link${isActive ? " active" : ""}`}
              onClick={(e) => {
                if (onClose) onClose();
                if (onSelectSection) {
                  e.preventDefault();
                  onSelectSection(itemKey);
                }
              }}
            >
              <span>
                <SidebarIcon name={step.key} />
                <span>{step.label}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      
    </aside>
  );
}
