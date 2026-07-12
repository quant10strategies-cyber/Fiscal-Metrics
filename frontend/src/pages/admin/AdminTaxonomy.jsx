import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";

export default function AdminTaxonomy() {
  const [areas, setAreas] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [newAuthor, setNewAuthor] = useState({ name: "", title: "", bio: "" });

  const loadAll = () => {
    api.get("/research-areas").then((r) => setAreas(r.data));
    api.get("/authors").then((r) => setAuthors(r.data));
  };
  useEffect(() => { loadAll(); }, []);

  const updateArea = async (a) => {
    await api.put(`/research-areas/${a.id}`, { name: a.name, slug: a.slug, description: a.description, icon: a.icon || "", display_order: a.display_order });
    toast.success("Research area updated.");
  };

  const addAuthor = async () => {
    if (!newAuthor.name) return;
    await api.post("/authors", newAuthor);
    setNewAuthor({ name: "", title: "", bio: "" });
    loadAll();
    toast.success("Author added.");
  };

  return (
    <div data-testid="admin-taxonomy-page">
      <h1 className="font-serif text-3xl mb-8">Research Areas & Authors</h1>

      <h2 className="font-serif text-xl mb-4">Research Areas</h2>
      <div className="grid gap-4 mb-12">
        {areas.map((a, i) => (
          <div key={a.slug} className="bg-white border border-fm-borderLight p-5 grid sm:grid-cols-2 gap-3" data-testid={`taxonomy-area-${a.slug}`}>
            <input value={a.name} onChange={(e) => { const next = [...areas]; next[i] = { ...a, name: e.target.value }; setAreas(next); }} className="border border-fm-borderLight px-3 py-2 text-sm font-semibold" />
            <input value={a.description} onChange={(e) => { const next = [...areas]; next[i] = { ...a, description: e.target.value }; setAreas(next); }} className="border border-fm-borderLight px-3 py-2 text-sm" />
            <button onClick={() => updateArea(areas[i])} data-testid={`save-area-${a.slug}`} className="text-fm-accent text-sm hover:underline self-start">Save</button>
          </div>
        ))}
      </div>

      <h2 className="font-serif text-xl mb-4">Authors</h2>
      <div className="grid gap-3 mb-8">
        {authors.map((a) => (
          <div key={a.slug} className="bg-white border border-fm-borderLight p-4" data-testid={`author-row-${a.slug}`}>
            <span className="font-semibold">{a.name}</span> — <span className="text-sm text-fm-muted">{a.title}</span>
          </div>
        ))}
      </div>
      <div className="bg-white border border-fm-borderLight p-6 grid gap-3 max-w-md">
        <h3 className="font-serif text-lg">Add Author</h3>
        <input placeholder="Name" data-testid="new-author-name-input" value={newAuthor.name} onChange={(e) => setNewAuthor({ ...newAuthor, name: e.target.value })} className="border border-fm-borderLight px-3 py-2 text-sm" />
        <input placeholder="Title" data-testid="new-author-title-input" value={newAuthor.title} onChange={(e) => setNewAuthor({ ...newAuthor, title: e.target.value })} className="border border-fm-borderLight px-3 py-2 text-sm" />
        <textarea placeholder="Bio" data-testid="new-author-bio-input" value={newAuthor.bio} onChange={(e) => setNewAuthor({ ...newAuthor, bio: e.target.value })} className="border border-fm-borderLight px-3 py-2 text-sm" />
        <button onClick={addAuthor} data-testid="add-author-button" className="bg-fm-ink text-white font-semibold py-2 hover:bg-fm-accent">Add Author</button>
      </div>
    </div>
  );
}
