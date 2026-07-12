import { Link, NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LayoutDashboard, FileText, Newspaper, FolderTree, Image, ShoppingCart, Users, Settings, FileStack, ShieldCheck, Inbox, LogOut } from "lucide-react";

const LINKS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/reports", label: "Reports", icon: FileText },
  { to: "/admin/articles", label: "Insights", icon: Newspaper },
  { to: "/admin/taxonomy", label: "Research Areas & Authors", icon: FolderTree },
  { to: "/admin/media", label: "Media Library", icon: Image },
  { to: "/admin/orders", label: "Orders & Entitlements", icon: ShoppingCart },
  { to: "/admin/forms", label: "Subscribers & Enquiries", icon: Inbox },
  { to: "/admin/users", label: "Users & Roles", icon: Users },
  { to: "/admin/pages", label: "Pages", icon: FileStack },
  { to: "/admin/security", label: "Security & Audit Logs", icon: ShieldCheck },
  { to: "/admin/settings", label: "Site Settings & SEO", icon: Settings },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-fm-bg font-sans" data-testid="admin-layout">
      <aside className="w-64 bg-fm-ink text-white flex-shrink-0 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-white/10">
          <Link to="/" className="font-serif font-bold text-lg">FISCAL <span className="text-fm-accent">METRICS</span></Link>
        </div>
        <nav className="flex-1 py-4 overflow-y-auto">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/admin"}
              data-testid={`admin-nav-${l.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
              className={({ isActive }) => `flex items-center gap-3 px-6 py-2.5 text-sm ${isActive ? "bg-white/10 text-white border-l-2 border-fm-accent" : "text-white/70 hover:text-white hover:bg-white/5"}`}
            >
              <l.icon size={16} /> {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10 text-xs text-white/50">
          <div className="mb-2">{user?.name} · {user?.role}</div>
          <button onClick={logout} data-testid="admin-logout-button" className="flex items-center gap-2 text-white/70 hover:text-white">
            <LogOut size={14} /> Log out
          </button>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto p-6 lg:p-10">{children}</div>
      </div>
    </div>
  );
}
