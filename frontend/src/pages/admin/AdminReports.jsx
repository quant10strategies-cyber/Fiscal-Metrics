import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { toast } from "sonner";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");

  const load = () => api.get("/reports/admin-list", { params: { status: statusFilter, page_size: 100 } }).then((r) => setReports(r.data.items));
  useEffect(() => { load(); }, [statusFilter]);

  const duplicate = async (id) => { await api.post(`/reports/${id}/duplicate`); toast.success("Duplicated."); load(); };
  const remove = async (id) => { if (window.confirm("Delete this report?")) { await api.delete(`/reports/${id}`); load(); } };

  return (
    <div data-testid="admin-reports-page">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-3xl">Reports</h1>
        <Link to="/admin/reports/new" data-testid="admin-new-report-button" className="bg-fm-accent text-white font-semibold px-5 py-2.5 hover:bg-fm-accentDark">New Report</Link>
      </div>
      <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm mb-4" data-testid="admin-reports-status-filter">
        <option value="">All Statuses</option>
        {["draft", "in_review", "approved", "scheduled", "published", "archived", "unpublished"].map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <table className="w-full text-sm bg-white border border-fm-borderLight">
        <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="p-3">Title</th><th className="p-3">Access</th><th className="p-3">Status</th><th className="p-3">Views</th><th className="p-3">Actions</th></tr></thead>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id} className="border-b border-fm-borderLight" data-testid={`admin-report-row-${r.slug}`}>
              <td className="p-3">{r.title}</td>
              <td className="p-3 capitalize">{r.access_type}</td>
              <td className="p-3 capitalize">{r.status}</td>
              <td className="p-3">{r.view_count}</td>
              <td className="p-3 flex gap-3">
                <Link to={`/admin/reports/${r.id}`} data-testid={`edit-report-${r.slug}`} className="text-fm-accent hover:underline">Edit</Link>
                <button onClick={() => duplicate(r.id)} className="text-fm-ink hover:underline">Duplicate</button>
                <button onClick={() => remove(r.id)} data-testid={`delete-report-${r.slug}`} className="text-fm-muted hover:underline">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
