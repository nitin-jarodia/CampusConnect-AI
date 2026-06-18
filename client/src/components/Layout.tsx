import { Bell, Briefcase, CalendarDays, Gauge, GraduationCap, LogOut, Sparkles, UserRound } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/placements", label: "Placements", icon: Briefcase },
  { to: "/recommendations", label: "Career AI", icon: Sparkles },
  { to: "/resume", label: "Resume", icon: GraduationCap },
  { to: "/notifications", label: "Alerts", icon: Bell },
  { to: "/profile", label: "Profile", icon: UserRound }
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const adminVisible = user?.role === "ORGANIZER" || user?.role === "PLACEMENT_ADMIN" || user?.role === "SUPER_ADMIN";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">CC</span>
          <span>
            <strong>CampusConnect AI</strong>
            <small>Campus & Career Growth</small>
          </span>
        </NavLink>

        <nav className="nav-list">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
          {adminVisible && (
            <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <Gauge size={18} />
              Operations
            </NavLink>
          )}
        </nav>

        <div className="sidebar-card">
          <span className="pill">Signed in as {user?.role.replace("_", " ")}</span>
          <strong>{user?.name}</strong>
          <button
            className="ghost-button"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
