import { useEffect, useState } from "react";
import { Routes, Route, NavLink, Link } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import SEO from "@/components/seo/SEO";
import ReportCard from "@/components/site/ReportCard";
import { toast } from "sonner";

const TABS = [
  { to: "/account", label: "Profile", end: true },
  { to: "/account/library", label: "Download Library" },
  { to: "/account/saved", label: "Saved Reports" },
  { to: "/account/orders", label: "Order History" },
  { to: "/account/billing", label: "Billing Profile" },
  { to: "/account/security", label: "Security" },
];

export default function Account() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="account-page">
      <SEO title="My Account" noindex canonical="/account" />
      <h1 className="font-serif text-3xl mb-8">My Account</h1>
      <div className="grid lg:grid-cols-[220px_1fr] gap-10">
        <nav className="flex flex-col gap-1" aria-label="Account navigation">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} data-testid={`account-tab-${t.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) => `px-4 py-2.5 text-sm border-l-2 ${isActive ? "border-fm-accent bg-white font-semibold" : "border-transparent text-fm-muted hover:text-fm-ink"}`}>
              {t.label}
            </NavLink>
          ))}
        </nav>
        <div>
          <Routes>
            <Route index element={<ProfileTab />} />
            <Route path="library" element={<LibraryTab />} />
            <Route path="saved" element={<SavedTab />} />
            <Route path="orders" element={<OrdersTab />} />
            <Route path="billing" element={<BillingTab />} />
            <Route path="security" element={<SecurityTab />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function ProfileTab() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.put("/account/profile", { name });
      await refresh();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally { setBusy(false); }
  };

  return (
    <div className="bg-white border border-fm-borderLight p-8 grid gap-4 max-w-md" data-testid="account-profile-tab">
      <div>
        <label className="text-xs uppercase tracking-widest text-fm-muted">Name</label>
        <input data-testid="account-name-input" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
      </div>
      <div>
        <label className="text-xs uppercase tracking-widest text-fm-muted">Email</label>
        <input disabled value={user?.email} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm bg-fm-bg text-fm-muted" />
      </div>
      <button onClick={save} disabled={busy} data-testid="account-save-profile-button" className="bg-fm-ink text-white font-semibold py-2.5 hover:bg-fm-accent disabled:opacity-60">Save Changes</button>
    </div>
  );
}

function LibraryTab() {
  const [library, setLibrary] = useState({ purchased: [], free: [] });
  useEffect(() => { api.get("/account/library").then((r) => setLibrary(r.data)); }, []);
  return (
    <div data-testid="account-library-tab">
      <h2 className="font-serif text-xl mb-4">Purchased Reports</h2>
      {library.purchased.length === 0 ? <p className="text-fm-muted mb-8">No purchased reports yet.</p> : (
        <div className="grid sm:grid-cols-2 gap-6 mb-10">{library.purchased.map((r) => <ReportCard key={r.id} report={r} />)}</div>
      )}
      <h2 className="font-serif text-xl mb-4">Free Reports</h2>
      {library.free.length === 0 ? <p className="text-fm-muted">No free reports downloaded yet.</p> : (
        <div className="grid sm:grid-cols-2 gap-6">{library.free.map((r) => <ReportCard key={r.id} report={r} />)}</div>
      )}
    </div>
  );
}

function SavedTab() {
  const [reports, setReports] = useState([]);
  useEffect(() => { api.get("/account/saved-reports").then((r) => setReports(r.data)); }, []);
  return (
    <div data-testid="account-saved-tab">
      {reports.length === 0 ? <p className="text-fm-muted">No saved reports yet.</p> : (
        <div className="grid sm:grid-cols-2 gap-6">{reports.map((r) => <ReportCard key={r.id} report={r} />)}</div>
      )}
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState([]);
  useEffect(() => { api.get("/orders/my").then((r) => setOrders(r.data)); }, []);
  const downloadInvoice = (invoiceId) => {
    window.location.href = `${process.env.REACT_APP_BACKEND_URL}/api/account/invoices/${invoiceId}/download`;
  };
  return (
    <div data-testid="account-orders-tab">
      {orders.length === 0 ? <p className="text-fm-muted">No orders yet.</p> : (
        <table className="w-full text-sm bg-white border border-fm-borderLight">
          <thead><tr className="border-b border-fm-borderLight text-left text-xs uppercase text-fm-muted"><th className="p-3">Report</th><th className="p-3">Amount</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Invoice</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-fm-borderLight" data-testid={`order-row-${o.id}`}>
                <td className="p-3">{o.report_title}</td>
                <td className="p-3">₹{(o.amount / 100).toLocaleString("en-IN")}</td>
                <td className="p-3 capitalize">{o.status}</td>
                <td className="p-3">{new Date(o.created_at).toLocaleDateString("en-IN")}</td>
                <td className="p-3">
                  {o.invoice_id ? (
                    <button onClick={() => downloadInvoice(o.invoice_id)} data-testid={`download-invoice-${o.id}`} className="text-fm-accent hover:underline">Download Invoice</button>
                  ) : <span className="text-fm-muted">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function BillingTab() {
  const { user, refresh } = useAuth();
  const [gstin, setGstin] = useState(user?.gstin || "");
  const save = async () => {
    await api.put("/account/profile", { gstin });
    await refresh();
    toast.success("Billing profile updated.");
  };
  return (
    <div className="bg-white border border-fm-borderLight p-8 grid gap-4 max-w-md" data-testid="account-billing-tab">
      <div>
        <label className="text-xs uppercase tracking-widest text-fm-muted">GSTIN (optional)</label>
        <input data-testid="account-gstin-input" value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
      </div>
      <button onClick={save} data-testid="account-save-billing-button" className="bg-fm-ink text-white font-semibold py-2.5 hover:bg-fm-accent">Save</button>
    </div>
  );
}

function SecurityTab() {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const changePassword = async () => {
    try {
      await api.post("/auth/change-password", { current_password: currentPw, new_password: newPw });
      toast.success("Password changed.");
      setCurrentPw(""); setNewPw("");
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail)); }
  };
  return (
    <div className="bg-white border border-fm-borderLight p-8 grid gap-4 max-w-md" data-testid="account-security-tab">
      <h2 className="font-serif text-lg">Change Password</h2>
      <input type="password" data-testid="current-password-input" placeholder="Current password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm" />
      <input type="password" data-testid="new-password-input" placeholder="New password" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm" />
      <button onClick={changePassword} data-testid="change-password-button" className="bg-fm-ink text-white font-semibold py-2.5 hover:bg-fm-accent">Update Password</button>
      <p className="text-xs text-fm-muted mt-4">Two-factor authentication is available for administrators from the Admin &gt; Security panel.</p>
    </div>
  );
}
