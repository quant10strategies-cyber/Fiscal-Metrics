import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import MediaUploadField from "@/components/admin/MediaUploadField";

const EMPTY = {
  title: "", subtitle: "", slug: "", excerpt: "", body_html: "", research_area: "", tags: [],
  author: "Fiscal Metrics Research", reviewer: "", publication_date: "", updated_date: "", reading_time: 5,
  featured_image: "", social_image: "", image_alt_text: "", caption: "", image_credit: "", related_report: "",
  key_findings: [], sources: [], footnotes: [], methodology_note: "", disclaimer: "", faqs: [],
  related_articles: [], related_reports: [], status: "draft", featured: false, homepage: false, display_order: 0,
  seo: { meta_title: "", meta_description: "", focus_keyword: "", secondary_keywords: [], canonical_url: "", noindex: false, nofollow: false, og_title: "", og_description: "", og_image: "", twitter_title: "", twitter_description: "" },
};

export default function AdminArticleEditor() {
  const { id } = useParams();
  const isNew = !id;
  const [form, setForm] = useState(EMPTY);
  const [areas, setAreas] = useState([]);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { api.get("/research-areas").then((r) => setAreas(r.data)); }, []);
  useEffect(() => {
    if (!isNew) {
      api.get("/articles/admin-list").then((r) => {
        const found = r.data.items.find((x) => x.id === id);
        if (found) setForm({ ...EMPTY, ...found });
      });
    }
  }, [id, isNew]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setList = (k, text) => set(k, text.split("\n").map((s) => s.trim()).filter(Boolean));

  const save = async () => {
    setBusy(true);
    try {
      const payload = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, form[k]]));
      if (isNew) {
        const { data } = await api.post("/articles", payload);
        toast.success("Insight created.");
        navigate(`/admin/articles/${data.id}`);
      } else {
        await api.put(`/articles/${id}`, payload);
        toast.success("Insight saved.");
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally { setBusy(false); }
  };

  return (
    <div data-testid="admin-article-editor-page" className="max-w-4xl">
      <h1 className="font-serif text-3xl mb-8">{isNew ? "New Insight" : `Edit: ${form.title}`}</h1>

      <Section title="Details">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} testId="article-title-input" />
        <TextField label="Subtitle" value={form.subtitle} onChange={(v) => set("subtitle", v)} testId="article-subtitle-input" />
        <TextField label="Slug (auto if blank)" value={form.slug} onChange={(v) => set("slug", v)} testId="article-slug-input" />
        <TextArea label="Excerpt" value={form.excerpt} onChange={(v) => set("excerpt", v)} testId="article-excerpt-input" />
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Research Area</label>
          <select data-testid="article-area-select" value={form.research_area} onChange={(e) => set("research_area", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
            <option value="">Select area</option>
            {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </div>
        <TextField label="Related Report Slug" value={form.related_report} onChange={(v) => set("related_report", v)} testId="article-related-report-input" />
        <TextField label="Reading Time (minutes)" type="number" value={form.reading_time} onChange={(v) => set("reading_time", parseInt(v) || 5)} testId="article-reading-time-input" />
      </Section>

      <Section title="Content">
        <TextArea label="Body HTML (H2-H6, p, ul/ol, blockquote, img, table allowed; sanitised on save)" value={form.body_html} onChange={(v) => set("body_html", v)} testId="article-body-input" rows={10} />
        <TextArea label="Key Findings (one per line)" value={form.key_findings.join("\n")} onChange={(v) => setList("key_findings", v)} testId="article-key-findings-input" />
        <TextArea label="Sources (one per line)" value={form.sources.join("\n")} onChange={(v) => setList("sources", v)} testId="article-sources-input" />
        <TextArea label="Disclaimer" value={form.disclaimer} onChange={(v) => set("disclaimer", v)} testId="article-disclaimer-input" />
      </Section>

      <Section title="Media">
        <MediaUploadField label="Featured Image (JPG/PNG)" value={form.featured_image} onChange={(v) => set("featured_image", v)} testId="upload-featured-image" />
        <MediaUploadField label="Social Share Image" value={form.social_image} onChange={(v) => set("social_image", v)} testId="upload-article-social-image" />
        <TextField label="Image Alt Text" value={form.image_alt_text} onChange={(v) => set("image_alt_text", v)} testId="article-alt-text-input" />
      </Section>

      <Section title="Workflow">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Status</label>
          <select data-testid="article-status-select" value={form.status} onChange={(e) => set("status", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
            {["draft", "in_review", "approved", "published", "archived", "unpublished"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <CheckField label="Featured" checked={form.featured} onChange={(v) => set("featured", v)} testId="article-featured-checkbox" />
        <CheckField label="Show on Homepage" checked={form.homepage} onChange={(v) => set("homepage", v)} testId="article-homepage-checkbox" />
      </Section>

      <button onClick={save} disabled={busy} data-testid="save-article-button" className="bg-fm-accent text-white font-semibold px-8 py-3 hover:bg-fm-accentDark disabled:opacity-60 mt-4">
        {busy ? "Saving..." : isNew ? "Create Insight" : "Save Changes"}
      </button>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-fm-borderLight p-6 mb-6">
      <h2 className="font-serif text-xl mb-4 border-b border-fm-borderLight pb-3">{title}</h2>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}
function TextField({ label, value, onChange, testId, type = "text" }) {
  return (<div><label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label><input data-testid={testId} type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" /></div>);
}
function TextArea({ label, value, onChange, testId, rows = 3 }) {
  return (<div><label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label><textarea data-testid={testId} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" /></div>);
}
function CheckField({ label, checked, onChange, testId }) {
  return (<label className="flex items-center gap-2 text-sm"><input type="checkbox" data-testid={testId} checked={!!checked} onChange={(e) => onChange(e.target.checked)} />{label}</label>);
}
