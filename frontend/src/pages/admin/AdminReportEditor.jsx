import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import MediaUploadField from "@/components/admin/MediaUploadField";

const EMPTY = {
  title: "", subtitle: "", slug: "", short_excerpt: "", executive_summary: "", full_description: "",
  primary_research_area: "", secondary_research_areas: [], tags: [], lead_author: "Fiscal Metrics Research",
  co_authors: [], reviewer: "", publication_date: "", updated_date: "", report_year: 2026, edition: "1st Edition",
  version: "1.0", report_number: "", language: "English", geographic_coverage: ["India"], industries: [],
  access_type: "free", regular_price: 0, sale_price: null, currency: "INR", tax_inclusive: true,
  personal_licence_text: "", enterprise_licence_text: "", free_download_mode: "direct",
  purchase_cta_text: "Buy Report", download_cta_text: "Download Free Report",
  key_findings: [], headline_statistics: [], table_of_contents: [], methodology: "", survey_sample: "",
  data_sources: "", limitations: "", disclaimer: "", suggested_citation: "", correction_note: "",
  version_history: [], faqs: [], related_reports: [], related_insights: [],
  cover_image: "", thumbnail_image: "", social_image: "", full_pdf: "", sample_pdf: "", supporting_images: [],
  dataset_url: "", alt_text: "", caption: "", credit: "",
  featured: false, homepage: true, latest: true, trending: false, display_order: 0, hide_from_archive: false,
  allow_indexing: true, allow_pdf_indexing: false, show_download_count: true, show_view_count: true,
  status: "draft", scheduled_publish_at: "", page_count: null, file_size_mb: null,
  seo: { meta_title: "", meta_description: "", focus_keyword: "", secondary_keywords: [], canonical_url: "", noindex: false, nofollow: false, og_title: "", og_description: "", og_image: "", twitter_title: "", twitter_description: "" },
};

export default function AdminReportEditor() {
  const { id } = useParams();
  const isNew = !id;
  const [form, setForm] = useState(EMPTY);
  const [areas, setAreas] = useState([]);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/research-areas").then((r) => setAreas(r.data));
  }, []);

  useEffect(() => {
    if (!isNew) {
      api.get("/reports/admin-list", { params: { page_size: 200 } }).then((r) => {
        const found = r.data.items.find((x) => x.id === id);
        if (found) setForm({ ...EMPTY, ...found });
      });
    }
  }, [id, isNew]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setList = (k, text) => set(k, text.split("\n").map((s) => s.trim()).filter(Boolean));
  const setSeo = (k, v) => setForm((f) => ({ ...f, seo: { ...f.seo, [k]: v } }));

  const save = async () => {
    setBusy(true);
    try {
      const payload = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, form[k]]));
      if (isNew) {
        const { data } = await api.post("/reports", payload);
        toast.success("Report created.");
        navigate(`/admin/reports/${data.id}`);
      } else {
        await api.put(`/reports/${id}`, payload);
        toast.success("Report saved.");
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const addStat = () => set("headline_statistics", [...form.headline_statistics, { label: "", value: "" }]);
  const updateStat = (i, key, val) => {
    const next = [...form.headline_statistics];
    next[i] = { ...next[i], [key]: val };
    set("headline_statistics", next);
  };

  return (
    <div data-testid="admin-report-editor-page" className="max-w-4xl">
      <h1 className="font-serif text-3xl mb-8">{isNew ? "New Report" : `Edit: ${form.title}`}</h1>

      <Section title="Basic Details">
        <TextField label="Title" value={form.title} onChange={(v) => set("title", v)} testId="report-title-input" />
        <TextField label="Subtitle" value={form.subtitle} onChange={(v) => set("subtitle", v)} testId="report-subtitle-input" />
        <TextField label="Slug (auto if blank)" value={form.slug} onChange={(v) => set("slug", v)} testId="report-slug-input" />
        <TextArea label="Short Excerpt" value={form.short_excerpt} onChange={(v) => set("short_excerpt", v)} testId="report-excerpt-input" />
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Primary Research Area</label>
          <select data-testid="report-primary-area-select" value={form.primary_research_area} onChange={(e) => set("primary_research_area", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
            <option value="">Select area</option>
            {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </div>
        <TextField label="Lead Author" value={form.lead_author} onChange={(v) => set("lead_author", v)} testId="report-author-input" />
        <TextField label="Publication Date (YYYY-MM-DD)" value={form.publication_date?.slice(0, 10) || ""} onChange={(v) => set("publication_date", v)} testId="report-pub-date-input" />
        <TextField label="Report Year" type="number" value={form.report_year} onChange={(v) => set("report_year", parseInt(v) || 2026)} testId="report-year-input" />
      </Section>

      <Section title="Access & Pricing">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Access Type</label>
          <select data-testid="report-access-type-select" value={form.access_type} onChange={(e) => set("access_type", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
            <option value="free">Free</option><option value="premium">Premium</option><option value="members">Members Only</option><option value="enterprise">Enterprise</option>
          </select>
        </div>
        {form.access_type === "premium" && (
          <TextField label="Regular Price (INR)" type="number" value={form.regular_price} onChange={(v) => set("regular_price", parseFloat(v) || 0)} testId="report-price-input" />
        )}
        {form.access_type === "free" && (
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Free Download Mode</label>
            <select data-testid="report-free-mode-select" value={form.free_download_mode} onChange={(e) => set("free_download_mode", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
              <option value="direct">Direct Download</option><option value="email_gated">Email-Gated</option><option value="account_required">Account Required</option>
            </select>
          </div>
        )}
      </Section>

      <Section title="Research Content">
        <TextArea label="Key Findings (one per line)" value={form.key_findings.join("\n")} onChange={(v) => setList("key_findings", v)} testId="report-key-findings-input" rows={4} />
        <TextArea label="Table of Contents (one per line)" value={form.table_of_contents.join("\n")} onChange={(v) => setList("table_of_contents", v)} testId="report-toc-input" rows={4} />
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Headline Statistics</label>
          {form.headline_statistics.map((s, i) => (
            <div key={i} className="flex gap-2 mt-2">
              <input placeholder="Label" value={s.label} onChange={(e) => updateStat(i, "label", e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm flex-1" />
              <input placeholder="Value" value={s.value} onChange={(e) => updateStat(i, "value", e.target.value)} className="border border-fm-borderLight px-3 py-2 text-sm w-28" />
            </div>
          ))}
          <button type="button" onClick={addStat} data-testid="add-headline-stat-button" className="text-xs text-fm-accent mt-2 hover:underline">+ Add statistic</button>
        </div>
        <TextArea label="Methodology" value={form.methodology} onChange={(v) => set("methodology", v)} testId="report-methodology-input" />
        <TextArea label="Data Sources" value={form.data_sources} onChange={(v) => set("data_sources", v)} testId="report-data-sources-input" />
        <TextArea label="Limitations" value={form.limitations} onChange={(v) => set("limitations", v)} testId="report-limitations-input" />
        <TextField label="Suggested Citation" value={form.suggested_citation} onChange={(v) => set("suggested_citation", v)} testId="report-citation-input" />
        <TextArea label="Full Description" value={form.full_description} onChange={(v) => set("full_description", v)} testId="report-full-description-input" rows={5} />
      </Section>

      <Section title="Media">
        <MediaUploadField label="Cover Image" value={form.cover_image} onChange={(v) => set("cover_image", v)} testId="upload-cover-image" />
        <MediaUploadField label="Thumbnail" value={form.thumbnail_image} onChange={(v) => set("thumbnail_image", v)} testId="upload-thumbnail" />
        <MediaUploadField label="Social Share Image" value={form.social_image} onChange={(v) => set("social_image", v)} testId="upload-social-image" />
        <MediaUploadField label="Full Report PDF (protected)" value={form.full_pdf} onChange={(v) => set("full_pdf", v)} accept=".pdf" protected={form.access_type !== "free"} testId="upload-full-pdf" />
        <MediaUploadField label="Sample PDF" value={form.sample_pdf} onChange={(v) => set("sample_pdf", v)} accept=".pdf" testId="upload-sample-pdf" />
        <TextField label="Alt Text" value={form.alt_text} onChange={(v) => set("alt_text", v)} testId="report-alt-text-input" />
      </Section>

      <Section title="Display Controls">
        <CheckField label="Featured" checked={form.featured} onChange={(v) => set("featured", v)} testId="report-featured-checkbox" />
        <CheckField label="Show on Homepage" checked={form.homepage} onChange={(v) => set("homepage", v)} testId="report-homepage-checkbox" />
        <CheckField label="Latest" checked={form.latest} onChange={(v) => set("latest", v)} testId="report-latest-checkbox" />
        <CheckField label="Trending" checked={form.trending} onChange={(v) => set("trending", v)} testId="report-trending-checkbox" />
        <CheckField label="Allow Search Engine Indexing" checked={form.allow_indexing} onChange={(v) => set("allow_indexing", v)} testId="report-allow-indexing-checkbox" />
      </Section>

      <Section title="SEO">
        <TextField label="Meta Title" value={form.seo.meta_title} onChange={(v) => setSeo("meta_title", v)} testId="report-seo-title-input" />
        <TextArea label="Meta Description" value={form.seo.meta_description} onChange={(v) => setSeo("meta_description", v)} testId="report-seo-description-input" />
        <TextField label="Focus Keyword" value={form.seo.focus_keyword} onChange={(v) => setSeo("focus_keyword", v)} testId="report-seo-keyword-input" />
        <CheckField label="Noindex" checked={form.seo.noindex} onChange={(v) => setSeo("noindex", v)} testId="report-seo-noindex-checkbox" />
      </Section>

      <Section title="Workflow">
        <div>
          <label className="text-xs uppercase tracking-widest text-fm-muted">Status</label>
          <select data-testid="report-status-select" value={form.status} onChange={(e) => set("status", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm">
            {["draft", "in_review", "approved", "scheduled", "published", "archived", "unpublished"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {form.status === "scheduled" && (
          <TextField label="Scheduled Publish At (ISO datetime)" value={form.scheduled_publish_at} onChange={(v) => set("scheduled_publish_at", v)} testId="report-scheduled-input" />
        )}
      </Section>

      <button onClick={save} disabled={busy} data-testid="save-report-button" className="bg-fm-accent text-white font-semibold px-8 py-3 hover:bg-fm-accentDark disabled:opacity-60 mt-4">
        {busy ? "Saving..." : isNew ? "Create Report" : "Save Changes"}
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
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <input data-testid={testId} type={type} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
    </div>
  );
}

function TextArea({ label, value, onChange, testId, rows = 3 }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <textarea data-testid={testId} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 mt-2 text-sm" />
    </div>
  );
}

function CheckField({ label, checked, onChange, testId }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" data-testid={testId} checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
