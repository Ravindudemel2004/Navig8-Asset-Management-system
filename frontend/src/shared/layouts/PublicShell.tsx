import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Menu, X, Home, BookOpen, ClipboardList, Library, Dumbbell, Mic } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../providers/AuthProvider";

const navItems = [
  { to: "/", label: "Home", end: true, icon: Home },
  { to: "/bookings", label: "Book", icon: ClipboardList },
  { to: "/my-bookings", label: "My bookings", icon: BookOpen },
  { to: "/external/library", label: "Library", icon: Library },
  { to: "/external/gym", label: "Gym", icon: Dumbbell },
  { to: "/external/auditorium", label: "Auditorium", icon: Mic },
];

export function PublicShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen bg-surface">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <img
              src="/images/brand/logo-full-light.svg"
              alt="Navig8 EFac"
              className="mx-auto h-12 w-auto mb-4"
            />
            <h1 className="text-2xl font-bold text-ink mb-2">Welcome to Navig8 EFac</h1>
            <p className="text-muted mb-6">Discover and book campus resources</p>
            <NavLink
              to="/login"
              className="inline-flex items-center gap-2 rounded-md bg-navy px-6 py-2 text-sm font-medium text-on-accent hover:bg-teal transition-colors shadow-sm"
            >
              Sign in or create an account
            </NavLink>
          </div>
          <Outlet />
        </main>
      </div>
    );
  }

  const isAdmin = user.roles.includes("admin");
  const visibleNavItems = navItems;

  return (
    <div className="min-h-screen bg-surface">
      {/* Mobile menu */}
      <nav className="bg-card shadow-sm border-b border-slate-100 sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            {/* Brand */}
            <div className="flex items-center gap-2">
              <img
                src="/images/brand/logo-mark.svg"
                alt="Navig8"
                className="h-8 w-auto"
              />
              <span className="text-lg font-bold text-navy">Navig8</span>
              <span className="text-xs font-medium text-muted">EFac</span>
            </div>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive
                      ? "inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-teal text-on-accent"
                      : "inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-muted hover:text-ink hover:bg-surface"
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin/dashboard"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-navy text-on-accent"
                >
                  Admin
                </NavLink>
              )}
            </div>

            {/* User menu */}
            <div className="hidden md:flex items-center gap-3">
              <span className="text-sm text-muted">{user.email}</span>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="rounded-md border border-slate-100 px-3 py-1 text-sm font-medium text-ink hover:bg-surface"
              >
                Sign out
              </button>
            </div>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden rounded-md p-2 text-ink"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-100">
            <div className="px-2 py-2 space-y-1">
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    isActive
                      ? "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium bg-teal text-on-accent"
                      : "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted hover:text-ink hover:bg-surface"
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium bg-navy text-on-accent"
                >
                  Admin
                </NavLink>
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-sm text-muted">{user.email}</span>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="rounded-md border border-slate-100 px-3 py-1 text-sm font-medium text-ink hover:bg-surface"
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}