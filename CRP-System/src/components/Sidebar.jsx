import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  getLastRegistrationId,
  saveLocalRegistration,
} from "../utils/firestoreSync.js";

const SIDEBAR_SECTIONS = [
  { key: "dashboard", label: "Dashboard", route: "dashboard" },
  { key: "company", label: "Company Registration", route: "register", step: "company" },
  { key: "directors", label: "Directors", route: "register", step: "directors" },
  { key: "stakeholders", label: "Stakeholders", route: "register", step: "stakeholders" },
  { key: "secretary", label: "Company Secretary", route: "register", step: "secretary" },
  {
    key: "beneficial-ownership",
    label: "Beneficial Ownership",
    route: "register",
    step: "beneficial-ownership",
  },
  {
    key: "registered-office",
    label: "Registered Office",
    route: "register",
    step: "registered-office",
  },
  { key: "documents", label: "Document Upload", route: "register", step: "documents" },
  { key: "review", label: "Review & Submit", route: "review" },
];

export default function Sidebar({ activeItem, onSelectSection }) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const currentKey = (() => {
    if (activeItem) return activeItem;
    if (location.pathname.startsWith("/review")) return "review";
    if (location.pathname.startsWith("/register")) {
      return searchParams.get("step") || "company";
    }
    return "dashboard";
  })();

  function buildPath(item, id) {
    if (item.route === "dashboard") return "/dashboard";
    if (item.route === "review") return `/review/${id}`;
    return `/register/${id}?step=${item.step}`;
  }

  // On the dashboard there is no registration in the URL, so fall back to the
  // last opened one, or start a new local draft if none exists yet.
  function resolveId() {
    if (routeId) return routeId;
    const last = getLastRegistrationId();
    if (last) return last;
    const suffix = Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, "0")
      .toUpperCase();
    const localId = `local-${suffix}`;
    saveLocalRegistration(localId, {
      refNo: `QCRP-2026-${suffix}`,
      status: "draft",
      createdAt: Date.now(),
      formData: {},
      documents: {},
    });
    return localId;
  }

  function handleClick(e, item) {
    if (onSelectSection) onSelectSection(item.key);
    if (item.route === "dashboard") return;
    e.preventDefault();
    navigate(buildPath(item, resolveId()));
  }

  return (
    <aside className="sidebar">
      <div className="side-title">Registration Sections</div>
      <nav aria-label="Portal navigation">
        {SIDEBAR_SECTIONS.map((item) => {
          const isActive = currentKey === item.key;
          const target = buildPath(item, routeId || "");

          return (
            <Link
              key={item.key}
              to={item.route === "dashboard" || routeId ? target : "#"}
              className={isActive ? "active" : undefined}
              onClick={(e) => handleClick(e, item)}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <p className="sidebar-note">
        Complete each section before proceeding to Review &amp; Submit.
      </p>
    </aside>
  );
}
