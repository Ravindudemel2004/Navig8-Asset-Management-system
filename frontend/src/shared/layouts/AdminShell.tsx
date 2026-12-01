import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, LogOut, ClipboardCheck, Boxes, Database, FileCode, FileText, MapPin, Users, BarChart2, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../providers/AuthProvider";

const navItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/booking-approvals", label: "Booking Approvals", icon: ClipboardCheck },
  { to: "/admin/asset-management", label: "Asset Management", icon: Boxes },
  { to: "/admin/asset-types", label: "Asset Types", icon: Database },
  { to: "/admin/schema-import", label: "Schema Import", icon: FileCode },
  { to: "/admin/schema-generation", label: "Schema Generation", icon: FileText },
  { to: "/admin/locations", label: "Departments & Rooms", icon: MapPin },
  { to: "/admin/reports", label: "Reports", icon: BarChart2 },
  { to: "/admin/users", label: "Users", icon: Users },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!user || !user.roles.includes("admin")) return null;

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Sidebar */}
      <aside
        className={`flex shrink-0 flex-col transition-all duration-200 border-r border-slate-100 bg-card ${
          sidebarOpen ? "w-16 md:w-64" : "w-16"
        }`}
      >
        {/* Brand & toggle */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
          {sidebarOpen && (
            <div className="hidden items-center gap-2 md:flex">
              <img
                src="/images/brand/logo-mark.svg"
                alt="Navig8"
                className="h-8 w-auto"
              />
              <div>
                <span className="text-lg font-bold text-navy">Navig8</span>
                <span className="text-xs font-medium text-muted">EFac Admin</span>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden rounded-md p-2 text-muted hover:text-ink hover:bg-surface md:inline-flex"
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                className={({ isActive: active }) => {
                  const base = "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors";
                  if (active) {
                    return `${base} bg-teal text-on-accent`;
                  }
                  return `${base} text-muted hover:text-ink hover:bg-surface`;
                }}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {sidebarOpen && <span className="hidden md:inline">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Sign out */}
        <div className="p-4 border-t border-slate-100">
          {sidebarOpen ? (
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-muted hover:text-ink hover:bg-surface"
              aria-label="Sign out"
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          ) : (
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="mx-auto rounded-md p-2 text-muted hover:text-ink hover:bg-surface"
              title="Sign out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <div className="p-3 sm:p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
