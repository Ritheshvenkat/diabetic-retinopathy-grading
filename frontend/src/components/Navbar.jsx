import React, { useState } from "react";
import { Eye, LogOut, Menu, User, X } from "lucide-react";

const PUBLIC_NAV = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "technology", label: "Technology" },
  { id: "detection", label: "Detection" },
  { id: "results", label: "Results" },
  { id: "contact", label: "Contact" },
];

export default function Navbar({ activePage, onNavigate, user, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="top-nav">
      <div className="nav-inner">
        <button className="brand-link" onClick={() => handleNav("home")} type="button">
          <div className="brand-mark">
            <Eye size={20} strokeWidth={2} />
          </div>
          <div className="brand-text">
            <strong>RetinaScope</strong>
            <span>Explainable DR Screening</span>
          </div>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {PUBLIC_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activePage === item.id ? "active" : ""}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <button
                type="button"
                className={`btn btn-sm ${activePage === "dashboard" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => handleNav("dashboard")}
              >
                <User size={15} />
                Dashboard
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={onLogout}
                title="Sign out"
              >
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`btn btn-sm ${activePage === "login" ? "btn-primary" : "btn-secondary"}`}
                onClick={() => handleNav("login")}
              >
                Sign In
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => handleNav("signup")}
              >
                Create Account
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          {PUBLIC_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activePage === item.id ? "active" : ""}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
          <hr style={{ border: "none", borderTop: "1px solid var(--stone)", margin: "6px 0" }} />
          {user ? (
            <>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleNav("dashboard")}>
                Dashboard ({user.full_name})
              </button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleNav("login")}>
                Sign In
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleNav("signup")}>
                Create Account
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
