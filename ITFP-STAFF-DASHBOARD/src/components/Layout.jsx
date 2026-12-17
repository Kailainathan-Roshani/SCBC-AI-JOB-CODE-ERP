import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, FilePlus, Calculator, FolderOpen, History, BarChart3, Settings, Menu } from 'lucide-react';

const NAV = [['/', 'Dashboard', LayoutDashboard], ['/customers', 'Customers', Users], ['/new', 'New ITFP Filing', FilePlus], ['/tax', 'Tax Calculations', Calculator],
  ['/documents', 'Documents', FolderOpen], ['/history', 'Filing History', History], ['/reports', 'Reports', BarChart3], ['/settings', 'Settings', Settings]];

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <header className="topbar">
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={20} /></button>
        <strong className="brand">ITFP <span>Staff Dashboard</span></strong>
        <small className="muted right">Individual Tax Filing · Internal use</small>
      </header>
      <div className="portal">
        <nav className={'sidebar' + (open ? ' open' : '')} onClick={() => setOpen(false)}>
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}><Icon size={17} />{label}</NavLink>
          ))}
        </nav>
        <main className="main"><Outlet /></main>
      </div>
    </div>
  );
}
