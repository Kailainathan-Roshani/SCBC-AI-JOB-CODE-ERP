const env = import.meta.env;
export const JOB_LINKS = {
  CRP: env.VITE_CRP_URL || 'https://scbc-ai-job-code-erp-crp-system.vercel.app/',
  LPR: env.VITE_LPR_URL || 'https://scbc-ai-job-code-erp-lpr-system-nys.vercel.app/',
  VPR: env.VITE_VPR_URL || 'https://scbc-ai-job-code-erp-vpr-system.vercel.app/',
  EAR: env.VITE_EAR_URL || 'https://scbc-ai-job-code-erp-ear-system-mw8.vercel.app/',
  LPL: env.VITE_LPL_URL || 'https://scbc-ai-job-code-erp-lpl-system.vercel.app/',
  CUR: env.VITE_CUR_URL || 'https://scbc-ai-job-code-erp-cur-system.vercel.app/',
  IAR: env.VITE_IAR_URL || 'https://scbc-ai-job-code-erp-iar-system.vercel.app/',
  SAR: env.VITE_SAR_URL || 'https://scbc-ai-job-code-erp-sar-system.vercel.app/', 
  F13: env.VITE_F13_URL || 'https://scbc-ai-job-code-erp-froms-13-syste-red.vercel.app/',

  CTFG: env.VITE_CTFG_URL || 'https://scbc-ai-job-code-erp-ctfg-e23i.vercel.app/',
  F15: env.VITE_F15_URL || 'https://scbc-ai-job-code-erp-f15-9ysg.vercel.app/',
  CTFR: env.VITE_CTFR_URL || 'https://scbc-ai-job-code-erp-profit-4xto.vercel.app/',
  CTFN: env.VITE_CTFN_URL || 'https://scbc-ai-job-code-erp-no-operation-c.vercel.app',
  SEC: env.VITE_SEC_URL || 'https://scbc-ai-job-code-erp-sec-xh1h.vercel.app/',
  CTFS: env.VITE_CTFS_URL || 'https://scbc-ai-job-code-erp-ctfs.vercel.app/',
  CTFV: env.VITE_CTFV_URL || 'https://scbc-ai-job-code-erp-ctfv-yjla.vercel.app/',
  F06: env.VITE_F06_URL || 'https://scbc-ai-job-code-erp-f06.vercel.app',
  
  F03: env.VITE_F03_URL || 'https://scbc-ai-job-code-erp-f03-system.vercel.app/',
  ITFA: env.VITE_ITFA_URL || 'https://itfa-dashboard.vercel.app/',
  VTF: env.VITE_VTF_URL || 'https://scbc-ai-job-code-erp-vtf-system.vercel.app/',
  VTR: env.VITE_VTR_URL || ' https://scbc-ai-job-code-erp-vtr-system.vercel.app/',
  ITFP: env.VITE_ITFP_URL || 'https://scbc-ai-job-code-erp-itfp-system.vercel.app/',

  ITFB: env.VITE_ITFB_URL || 'https://scbc-ai-job-code-erp-itfb-system.vercel.app/',
  CRG: env.VITE_CRG_URL || 'https://scbc-ai-job-code-erp-crg-system.vercel.app/',
  F20: env.VITE_F20_URL || 'https://scbc-ai-job-code-erp-f20-system.vercel.app/',
  ITFD: env.VITE_ITFD_URL || 'https://scbc-ai-job-code-erp-itfd-system.vercel.app/',
};

export const CRP_URL = JOB_LINKS.CRP;
export const ITFA_URL = JOB_LINKS.ITFA;
export const CTFN_URL = JOB_LINKS.CTFN;