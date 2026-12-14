import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { SIDEBAR_GROUPS } from './navigationConfig';
import { useApp } from '../../context/AppContext';

function BrandEmblem() {
  return (
    <svg
      viewBox="0 0 44 44"
      width="38"
      height="38"
      fill="none"
      className="ctfg-sidebar-logo"
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill="#151D2B" stroke="rgba(234,179,8,0.48)" />
      <path
        d="M22 6L36 12V22C36 30.2 30 36.4 22 38.6C14 36.4 8 30.2 8 22V12L22 6Z"
        stroke="#EAB308"
        strokeWidth="2"
        fill="rgba(234,179,8,0.12)"
      />
      <path
        d="M17.5 22.2L20.6 25.4L27 18.8"
        stroke="#10B981"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LeftSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navigate = useNavigate();
  const { companySettings, unreadCount } = useApp();
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (groupId) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <>
      <div
        className={`ctfg-sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`ctfg-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
        aria-label="Primary Module Sidebar"
      >
        <div
          className="ctfg-sidebar-brand"
          onClick={() => {
            navigate('/dashboard');
            onCloseMobile();
          }}
        >
          {companySettings.logoUrl ? (
            <img
              src={companySettings.logoUrl}
              alt={companySettings.companyName}
              className="ctfg-sidebar-logo"
            />
          ) : (
            <BrandEmblem />
          )}

          {!collapsed && (
            <div className="ctfg-sidebar-brand-text">
              <strong>{(companySettings.companyName || 'CTFG GUARANTEE LIMITED').toUpperCase()}</strong>
              <small>Management System</small>
            </div>
          )}

          <button
            type="button"
            className="ctfg-icon-action ctfg-mobile-close-btn"
            aria-label="Close sidebar"
            onClick={(e) => {
              e.stopPropagation();
              onCloseMobile();
            }}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="ctfg-sidebar-nav">
          {SIDEBAR_GROUPS.map((group) => {
            const isGroupCollapsed = Boolean(collapsedGroups[group.id]);
            const showGroupItems = collapsed || !isGroupCollapsed;

            return (
              <div key={group.id} className="ctfg-sidebar-group">
                {collapsed ? (
                  <div className="ctfg-sidebar-divider" />
                ) : (
                  <button
                    type="button"
                    className="ctfg-sidebar-group-btn"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={!isGroupCollapsed}
                  >
                    <span>{group.title}</span>
                    {isGroupCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}

                {showGroupItems &&
                  group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          `ctfg-sidebar-link ${isActive ? 'active' : ''}`
                        }
                        onClick={onCloseMobile}
                      >
                        <Icon size={18} style={{ flexShrink: 0 }} />
                        {!collapsed && (
                          <span className="ctfg-sidebar-link-label">{item.label}</span>
                        )}
                        {!collapsed && item.showBadge && unreadCount > 0 && (
                          <span className="pill">{unreadCount}</span>
                        )}
                      </NavLink>
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <div className="ctfg-sidebar-footer">
          <button
            type="button"
            className="ctfg-sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <>
                <PanelLeftClose size={17} />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
