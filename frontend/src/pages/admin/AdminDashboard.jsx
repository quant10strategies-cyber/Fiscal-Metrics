import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/admin/dashboard").then((r) => setStats(r.data)); }, []);
  if (!stats) return <p className="text-fm-muted">Loading...</p>;

  const cards = [
    { label: "Total Reports", value: stats.total_reports },
    { label: "Published Reports", value: stats.published_reports },
    { label: "Draft Reports", value: stats.draft_reports },
    { label: "Published Insights", value: stats.published_insights },
    { label: "Free Downloads (30d)", value: stats.free_downloads },
    { label: "Premium Orders (30d)", value: stats.premium_downloads },
    { label: "Revenue (30d)", value: `₹${stats.revenue.toLocaleString("en-IN")}` },
    { label: "Pending Payments", value: stats.pending_payments },
    { label: "Failed Payments", value: stats.failed_payments },
    { label: "Newsletter Subscribers", value: stats.newsletter_subscribers },
    { label: "Enterprise Enquiries", value: stats.enterprise_enquiries },
  ];

  return (
    <div data-testid="admin-dashboard-page">
      <h1 className="font-serif text-3xl mb-8">Dashboard</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-fm-borderLight p-5" data-testid={`dashboard-stat-${c.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
            <div className="text-2xl font-serif">{c.value}</div>
            <div className="text-xs uppercase text-fm-muted mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white border border-fm-borderLight p-6">
          <h2 className="font-serif text-lg mb-4">Recent Orders</h2>
          {stats.recent_orders.length === 0 ? <p className="text-sm text-fm-muted">No orders yet.</p> : (
            <table className="w-full text-sm"><tbody>
              {stats.recent_orders.map((o) => (
                <tr key={o.id} className="border-b border-fm-borderLight"><td className="py-2">{o.report_title}</td><td className="py-2 capitalize">{o.status}</td><td className="py-2">₹{(o.amount / 100).toLocaleString("en-IN")}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
        <div className="bg-white border border-fm-borderLight p-6">
          <h2 className="font-serif text-lg mb-4">Recent Admin Activity</h2>
          <ul className="text-sm grid gap-2">
            {stats.recent_activity.map((a) => (
              <li key={a.id} className="border-b border-fm-borderLight pb-2 text-fm-muted">{a.action} — {a.resource_type} · {new Date(a.created_at).toLocaleString("en-IN")}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex gap-4 mt-10">
        <Link to="/admin/reports/new" data-testid="dashboard-new-report-link" className="bg-fm-accent text-white font-semibold px-5 py-2.5 hover:bg-fm-accentDark">New Report</Link>
        <Link to="/admin/articles/new" data-testid="dashboard-new-article-link" className="border border-fm-ink font-semibold px-5 py-2.5 hover:bg-fm-ink hover:text-white">New Insight</Link>
      </div>
    </div>
  );
}
