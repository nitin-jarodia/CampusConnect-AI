import { Briefcase, CalendarDays, Gauge, GraduationCap, LogOut, UserRound } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: Gauge },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/placements", label: "Placements", icon: Briefcase },
  { to: "/resume", label: "Resume", icon: GraduationCap },
  { to: "/profile", label: "Profile", icon: UserRound }
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
