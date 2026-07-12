import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { toast } from "sonner";

export default function AdminArticles() {
  const [articles, setArticles] = useState([]);
  const load = () => api.get("/articles/admin-list").then((r) => setArticles(r.data.items));
  useEffect(() => { load(); }, []);
  const remove = async (id) => { if (window.confirm("Delete this article?")) { await api.delete(`/articles/${id}`); load(); toast.success("Deleted."); } };

  return (
    <div data-testid="admin-articles-page">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-3xl">Insights</h1>
        <Link to="/admin/articles/new" data-testid="admin-new-article-button" className="bg-fm-accent text-white font-semibold px-5 py-2.5 hover:bg-fm-accentDark">New Insight</Link>
      </div>
      <table className="w-full text-sm bg-white border border-fm-borderLight">
        <thead><tr className="text-left border-b border-fm-borderLight text-xs uppercase text-fm-muted"><th className="p-3">Title</th><th className="p-3">Status</th><th className="p-3">Related Report</th><th className="p-3">Actions</th></tr></thead>
        <tbody>
          {articles.map((a) => (
            <tr key={a.id} className="border-b border-fm-borderLight" data-testid={`admin-article-row-${a.slug}`}>
              <td className="p-3">{a.title}</td>
              <td className="p-3 capitalize">{a.status}</td>
              <td className="p-3">{a.related_report}</td>
              <td className="p-3 flex gap-3">
                <Link to={`/admin/articles/${a.id}`} data-testid={`edit-article-${a.slug}`} className="text-fm-accent hover:underline">Edit</Link>
                <button onClick={() => remove(a.id)} data-testid={`delete-article-${a.slug}`} className="text-fm-muted hover:underline">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
