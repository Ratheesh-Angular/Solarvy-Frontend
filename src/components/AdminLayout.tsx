import { NavLink, Outlet, useNavigate, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  adminGetMe,
  clearAdminToken,
  type AdminUser,
} from "../lib/adminApi";
import {
  ADMIN_NAV_ITEMS,
  ADMIN_NAV_SECTIONS,
  adminHasPageAccess,
} from "../lib/adminNav";
import PageSeo from "./PageSeo";
import logo from "../assets/images/logo-dark.png";

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Mobile menu: lock page scroll, close on Escape / when resized to desktop.
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await adminGetMe();
        if (!cancelled) setUser(me);
      } catch {
        clearAdminToken();
        if (!cancelled) navigate("/admin/login", { replace: true });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogout = () => {
    clearAdminToken();
    navigate("/admin/login", { replace: true });
  };

  const displayName = user
    ? user.email || user.username
    : "Loading...";

  return (
    <div className="admin-shell">
      <PageSeo
        title="Admin | SolarVy"
        description="Solarvy admin console."
        path="/admin"
        noindex
      />
      <header className="admin-header">
        <div className="admin-header-left">
          <button
            type="button"
            className="admin-menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link to="/admin/dashboard" className="admin-header-brand">
            <img src={logo} alt="Solarvy" className="admin-header-logo" />
            <span className="admin-header-badge">Admin</span>
          </Link>
        </div>
        <div className="admin-header-actions">
          <span className="admin-header-user">{displayName}</span>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </header>

      <div className="admin-body">
        <div
          className={`admin-sidebar-backdrop${menuOpen ? " is-open" : ""}`}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
        <aside
          id="admin-sidebar"
          className={`admin-sidebar${menuOpen ? " is-open" : ""}`}
        >
          <div className="admin-sidebar-head">
            <div className="admin-sidebar-user">
              <span className="admin-sidebar-user-label">Signed in as</span>
              <span className="admin-sidebar-user-name">{displayName}</span>
            </div>
            <button
              type="button"
              className="admin-menu-toggle"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav className="admin-nav">
            {ADMIN_NAV_SECTIONS.map((section, sectionIndex) => {
              const items = ADMIN_NAV_ITEMS.filter(
                (item) =>
                  item.section === section && adminHasPageAccess(user, item.key),
              );
              if (items.length === 0) return null;
              return (
                <div key={section}>
                  <p
                    className={
                      sectionIndex === 0
                        ? "admin-nav-label"
                        : "admin-nav-label admin-nav-label-spaced"
                    }
                  >
                    {section}
                  </p>
                  {items.map((item) => (
                    <NavLink
                      key={item.key}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `admin-nav-link${isActive ? " is-active" : ""}`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              );
            })}

            {adminHasPageAccess(user, "users-roles") && (
              <>
                <p className="admin-nav-label admin-nav-label-spaced">Admin</p>
                <NavLink
                  to="/admin/users-roles"
                  className={({ isActive }) =>
                    `admin-nav-link${isActive ? " is-active" : ""}`
                  }
                >
                  Users &amp; Roles
                </NavLink>
                {/* <NavLink
                  to="/admin/data-management"
                  className={({ isActive }) =>
                    `admin-nav-link${isActive ? " is-active" : ""}`
                  }
                >
                  Data Management
                </NavLink> */}
              </>
            )}
          </nav>
          <div className="admin-sidebar-foot">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
        </aside>

        <main className="admin-content">
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
}
