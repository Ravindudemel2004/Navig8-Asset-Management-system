import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const navItems = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/booking-approvals", label: "Booking Approvals" },
  { to: "/admin/asset-management", label: "Asset Management" },
  { to: "/admin/asset-types", label: "Asset Types" },
  { to: "/admin/schema-import", label: "Schema Import" },
  { to: "/admin/schema-generation", label: "Schema Generation" },
  { to: "/admin/locations", label: "Locations" },
  { to: "/reports", label: "Reports" },
  { to: "/", label: "Discovery" },
  { to: "/admin/users", label: "Users" },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user || !user.roles.includes("admin")) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      <aside className="flex md:w-64 flex-col border-r border-gray-200 bg-white">
        <div className="p-6 border-b border-gray-200">
          <span className="text-xl font-bold text-blue-600">Navig8</span>
          <span className="text-xs font-semibold text-gray-600">EFac Admin</span>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 hover:bg-gray-100"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200">
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Sign out
          </button>
        </div>
      </aside>
      <div className="flex-1 p-6">
        <Outlet />
      </div>
    </div>
  );
}