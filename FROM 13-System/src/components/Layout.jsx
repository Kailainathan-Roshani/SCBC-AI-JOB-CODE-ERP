import { useState } from "react";
import Topbar from "./Topbar.jsx";
import Sidebar from "./Sidebar.jsx";

export default function Layout({ children, activeItem, onSelectSection }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <Topbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
      <div className="portal">
        <Sidebar
          activeItem={activeItem}
          onSelectSection={onSelectSection}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <main className="main">{children}</main>
      </div>
    </>
  );
}
