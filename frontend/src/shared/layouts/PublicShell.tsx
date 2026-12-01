import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const navItems = [
  { to: "/", label: "Home", end: true },
  { to: "/assets", label: "Assets", adminOnly: true },
  { to: "/bookings", label: "Book" },
  { to: "/my-bookings", label: "My Bookings" },
  { to: "/external/library", label: "Library" },
  { to: "/external/gym", label: "Gym" },
  { to: "/external/auditorium", label: "Auditorium" },
];

export function PublicShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return <main className="max-w-7xl mx-auto p-6"><NavLink className="text-blue-700" to="/login">Sign in or create an account</NavLink><Outlet /></main>;
  }
  const isAdmin = user.roles.includes("admin");
  const visibleNavItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-blue-600">Navig8</span>
              <span className="text-sm font-semibold text-gray-600">EFac</span>
            </div>
            <div className="flex flex-wrap gap-2 text-sm font-medium">
              {isAdmin && <NavLink to="/admin/dashboard">Admin</NavLink>}
              {visibleNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive
                      ? "text-blue-600"
                      : "text-gray-600 hover:text-blue-600"
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-700">{user.email}</span>
              <button
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="rounded-md border border-gray-300 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
