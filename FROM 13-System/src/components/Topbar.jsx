import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { isFirebaseConfigured } from "../utils/firestoreSync.js";

export default function Topbar({ onToggleSidebar }) {
  const firebaseReady = isFirebaseConfigured();
  const [online, setOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const statusLabel = !firebaseReady
    ? "Local Mode"
    : online
      ? "Online"
      : "Offline";

  return (
    <header className="topbar">
      <div className="container">
        {onToggleSidebar && (
          <button
            type="button"
            className="menu-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            &#9776;
          </button>
        )}

        <Link to="/" className="brand">
          <span className="brand-mark">F13</span>
          <span className="brand-text">
            <strong>Form 13</strong>
            <small>Notice of Change of Registered Office Address</small>
          </span>
        </Link>

        <nav className="nav right" style={{ alignItems: "center" }}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            Dashboard
          </NavLink>
          <div
            className="top-status"
            title={
              !firebaseReady
                ? "Running in local browser storage mode"
                : online
                  ? "Connected to Firebase Firestore & Storage"
                  : "Offline — changes saved locally"
            }
          >
            <span
              className={`status-dot ${
                firebaseReady && online ? "online" : "offline"
              }`}
            />
            <span>{statusLabel}</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
