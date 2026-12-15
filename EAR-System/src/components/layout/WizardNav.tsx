import { createContext } from 'react';

/** Lets the sidebar show and control the steps of the wizard that is currently open. */
export interface WizardNavState {
  currentStep: number;
  select: (index: number) => void;
}

export const WizardNavContext = createContext<{
  nav: WizardNavState | null;
  setNav: (nav: WizardNavState | null) => void;
}>({ nav: null, setNav: () => {} });
