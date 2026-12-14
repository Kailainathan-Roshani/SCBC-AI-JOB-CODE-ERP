const env = import.meta.env;
export const JOB_LINKS = {
  CRP: env.VITE_CRP_URL || 'https://scbc-ai-job-code-erp-crp-system.vercel.app/',
  LPR: env.VITE_LPR_URL || 'https://scbc-ai-job-code-erp-lpr-system-nys.vercel.app/',
  VPR: env.VITE_VPR_URL || 'https://scbc-ai-job-code-erp-vpr-system.vercel.app/',
  EAR: env.VITE_EAR_URL || 'https://scbc-ai-job-code-erp-ear-system-mw8.vercel.app/',
  LPL: env.VITE_LPL_URL || 'https://scbc-ai-job-code-erp-lpl-system.vercel.app/',
  CUR: env.VITE_CUR_URL || 'https://scbc-ai-job-code-erp-cur-system.vercel.app/',
  F15: env.VITE_F15_URL || 'https://scbc-ai-job-code-erp-f15.vercel.app/',
  FSP: env.VITE_FSP_URL || 'https://scbc-ai-job-code-erp-profit.vercel.app/',
  CTFN: env.VITE_CTFN_URL || 'https://scbc-ctfn.web.app/',
  
};

export const CRP_URL = JOB_LINKS.CRP;
export const ITFA_URL = JOB_LINKS.ITFA;
export const CTFN_URL = JOB_LINKS.CTFN;