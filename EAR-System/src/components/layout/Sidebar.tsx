import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { WIZARD_STEPS } from '../../utils/earValidation';
import { WizardNavContext } from './WizardNav';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { nav } = useContext(WizardNavContext);

  return (
    <aside
      className={`sidebar${isOpen ? ' open' : ''}`}
      aria-label="Primary Navigation"
    >
      <div className="side-title">Report Sections</div>

      <nav aria-label="Main Menu">
        <NavLink to="/" end onClick={onClose}>
          <span>
            <FiHome aria-hidden="true" />
            <span>Dashboard</span>
          </span>
        </NavLink>
      </nav>

      <nav aria-label="Report sections">
        {WIZARD_STEPS.map((item, idx) => {
          const active = nav?.currentStep === idx;
          return (
            <button
              key={item.key}
              type="button"
              className={`side-link${active ? ' active' : ''}`}
              aria-current={active ? 'step' : undefined}
              onClick={() => {
                if (nav) nav.select(idx);
                else navigate('/ear/new', { state: { step: idx } });
                onClose();
              }}
            >
              {item.title}
            </button>
          );
        })}
      </nav>

      <p className="side-help">Complete each section before submitting the report.</p>
    </aside>
  );
};