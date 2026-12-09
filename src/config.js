
// Address of Santhiya's CRP system. Set VITE_CRP_URL in .env when it is hosted somewhere else.
export const CRP_URL = import.meta.env.VITE_CRP_URL || 'http://localhost:5176/';
// Address of ITFA Dashboard
export const ITFA_URL = import.meta.env.VITE_ITFA_URL || 'http://localhost:5177/';

// F20 standalone dashboard
export const F20_URL = import.meta.env.VITE_F20_URL || 'http://localhost:5178/f20.html';
