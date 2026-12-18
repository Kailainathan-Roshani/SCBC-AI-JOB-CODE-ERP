import { DFM_BASE_PATH, MODULE_CODE, MODULE_NAME, ROLES } from './constants/dfmConstants.js';
import { DFMModuleRoutes } from './App.jsx';

const bothRoles = [ROLES.STAFF, ROLES.ADMIN];

/**
 * Integration exports for the SCBC Unified 35-Module Portal (`src/modules/dfm/`).
 * Mount inside the portal's shared <MainLayout> with <Outlet />:
 *   <Route path="/dfm/*" element={<DFMRoutes />} />
 */
export const DFMRoutes = DFMModuleRoutes;

export const dfmNavItem = {
  code: MODULE_CODE,
  label: MODULE_NAME,
  path: DFM_BASE_PATH,
  roles: bothRoles,
};

export const dfmSubNavItems = [
  { label: 'DFM Dashboard', path: DFM_BASE_PATH, roles: bothRoles },
  { label: 'New DFM Record', path: `${DFM_BASE_PATH}/new`, roles: [ROLES.STAFF] },
  { label: 'Review Queue', path: `${DFM_BASE_PATH}/review`, roles: bothRoles },
  { label: 'Activity History', path: `${DFM_BASE_PATH}/activity`, roles: bothRoles },
];

export default DFMRoutes;
