import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, Menu, X, User } from "lucide-react";
import { NAV_LINKS } from "@/constants/nav";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [logo, setLogo] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
  }, [mobileOpen]);

  useEffect(() => {
    api.get("/settings/public").then((r) => {
      setLogo(r.data.logo_header);
      if (r.data.favicon) {
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement("link");
          link.rel = "icon";
          document.head.appendChild(link);
        }
        link.href = `${process.env.REACT_APP_BACKEND_URL}/api/media/file/${r.data.favicon}`;
      }
    }).catch(() => {});
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-fm-borderLight">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 lg:h-20">
        <Link to="/" data-testid="logo-link" className="flex items-center gap-2">
          {logo ? (
            <img src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${logo}`} alt="Fiscal Metrics" className="h-9 lg:h-11 w-auto" />
          ) : (
            <span className="font-serif font-bold text-xl lg:text-2xl tracking-tight text-fm-ink">
              FISCAL <span className="text-fm-accent">METRICS</span>
            </span>
          )}
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.path}
              to={l.path}
              data-testid={`nav-link-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `text-sm font-medium pb-1 border-b-2 transition-colors ${isActive ? "border-fm-accent text-fm-ink" : "border-transparent text-fm-ink/80 hover:text-fm-ink hover:border-fm-ink/30"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            aria-label="Search"
            data-testid="search-toggle-button"
            onClick={() => setSearchOpen(true)}
            className="p-2 text-fm-ink hover:text-fm-accent transition-colors"
          >
            <Search size={19} />
          </button>
          {user ? (
            <Link to="/account" data-testid="account-link" className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-fm-ink hover:text-fm-accent">
              <User size={16} /> {user.name?.split(" ")[0]}
            </Link>
          ) : (
            <Link to="/login" data-testid="sign-in-link" className="hidden sm:block text-sm font-medium text-fm-ink hover:text-fm-accent">
              Sign In
            </Link>
          )}
          <Link
            to="/research"
            data-testid="browse-reports-cta"
            className="hidden sm:inline-flex items-center bg-fm-accent text-white text-sm font-semibold px-4 py-2 hover:bg-fm-accentDark transition-colors"
          >
            Browse Reports
          </Link>
          <button
            aria-label="Open menu"
            data-testid="mobile-menu-toggle"
            className="lg:hidden p-2 text-fm-ink"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="fixed inset-0 bg-fm-ink/95 z-[60] flex flex-col items-center justify-center px-6" data-testid="search-overlay">
          <button aria-label="Close search" onClick={() => setSearchOpen(false)} className="absolute top-6 right-6 text-white" data-testid="search-close-button">
            <X size={26} />
          </button>
          <form onSubmit={submitSearch} className="w-full max-w-2xl">
            <label htmlFor="global-search-input" className="block text-white/60 text-xs uppercase tracking-widest mb-3">Search Fiscal Metrics</label>
            <input
              id="global-search-input"
              data-testid="global-search-input"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Reports, insights, authors, tags..."
              className="w-full bg-transparent border-b-2 border-white text-white font-serif text-2xl sm:text-4xl py-3 focus:outline-none placeholder:text-white/30"
            />
          </form>
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 bg-white z-[60] flex flex-col lg:hidden" data-testid="mobile-nav-panel">
          <div className="flex items-center justify-between h-16 px-4 border-b border-fm-borderLight">
            <span className="font-serif font-bold text-lg">FISCAL METRICS</span>
            <button aria-label="Close menu" data-testid="mobile-menu-close" onClick={() => setMobileOpen(false)}>
              <X size={24} />
            </button>
          </div>
          <nav className="flex flex-col p-4 gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.path}
                to={l.path}
                onClick={() => setMobileOpen(false)}
                className="py-3 border-b border-fm-borderLight text-base font-medium text-fm-ink"
              >
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <Link to="/account" onClick={() => setMobileOpen(false)} className="py-3 border-b border-fm-borderLight text-base font-medium text-fm-ink">My Account</Link>
            ) : (
              <Link to="/login" onClick={() => setMobileOpen(false)} className="py-3 border-b border-fm-borderLight text-base font-medium text-fm-ink">Sign In</Link>
            )}
            <Link to="/research" onClick={() => setMobileOpen(false)} className="mt-4 bg-fm-accent text-white text-center font-semibold py-3">
              Browse Reports
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
