import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function AdminPages() {
  const [pages, setPages] = useState([]);
  const [active, setActive] = useState(null);
  const load = () => api.get("/pages").then((r) => setPages(r.data));
  useEffect(() => { load(); }, []);

  const save = async () => {
    await api.put(`/pages/${active.id}`, { title: active.title, slug: active.slug, content_html: active.content_html, noindex: active.noindex, seo: active.seo || {} });
    toast.success("Page saved.");
    load();
  };

  return (
    <div data-testid="admin-pages-page">
      <h1 className="font-serif text-3xl mb-8">Pages (Legal & Institutional)</h1>
      <div className="grid lg:grid-cols-[280px_1fr] gap-8">
        <ul className="flex flex-col gap-1" data-testid="admin-pages-list">
          {pages.map((p) => (
            <li key={p.id}>
              <button onClick={() => setActive(p)} data-testid={`page-select-${p.slug}`} className={`w-full text-left px-3 py-2 text-sm ${active?.id === p.id ? "bg-white font-semibold border-l-2 border-fm-accent" : "text-fm-muted hover:text-fm-ink"}`}>
                {p.title}
              </button>
            </li>
          ))}
        </ul>
        {active && (
          <div className="bg-white border border-fm-borderLight p-6 grid gap-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-fm-muted">Title</label>
              <input data-testid="page-title-input" value={active.title} onChange={(e) => setActive({ ...active, title: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-fm-muted">Content (HTML)</label>
              <textarea data-testid="page-content-input" rows={10} value={active.content_html} onChange={(e) => setActive({ ...active, content_html: e.target.value })} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" data-testid="page-noindex-checkbox" checked={!!active.noindex} onChange={(e) => setActive({ ...active, noindex: e.target.checked })} /> Noindex this page
            </label>
            <button onClick={save} data-testid="save-page-button" className="bg-fm-accent text-white font-semibold py-2.5 hover:bg-fm-accentDark self-start px-6">Save Page</button>
          </div>
        )}
      </div>
    </div>
  );
}
