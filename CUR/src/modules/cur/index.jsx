import { Navigate, Route, Routes } from "react-router-dom";
import { CUR_BASE, MODULE_CODE, MODULE_LABEL, ROLES } from "./constants.js";
import CURActivity from "./pages/CURActivity.jsx";
import CURDashboard from "./pages/CURDashboard.jsx";
import CURForm from "./pages/CURForm.jsx";
import CURView from "./pages/CURView.jsx";

const BOTH_ROLES = [ROLES.STAFF, ROLES.ADMIN];

export function CURRoutes() {
  return (
    <Routes>
      <Route index element={<CURDashboard />} />
      <Route path="new" element={<CURForm />} />
      <Route path="edit/:id" element={<CURForm />} />
      <Route path="view/:id" element={<CURView />} />
      <Route path="activity" element={<CURActivity />} />
      <Route path="*" element={<Navigate to={CUR_BASE} replace />} />
    </Routes>
  );
}

export const curNavItem = {
  code: MODULE_CODE,
  label: MODULE_LABEL,
  path: CUR_BASE,
  roles: BOTH_ROLES,
};

export const curSubNavItems = [
  { label: "Dashboard", path: CUR_BASE, roles: BOTH_ROLES },
  { label: "New Application", path: `${CUR_BASE}/new`, roles: BOTH_ROLES },
  {
    label: "Activity History",
    path: `${CUR_BASE}/activity`,
    roles: BOTH_ROLES,
  },
];
