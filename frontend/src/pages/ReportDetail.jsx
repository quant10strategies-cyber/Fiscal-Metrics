import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import SEO from "@/components/seo/SEO";
import AccessBadge from "@/components/site/AccessBadge";
import ShareBar from "@/components/site/ShareBar";
import { toast } from "sonner";
import { Download, FileText, ShieldCheck } from "lucide-react";

export default function ReportDetail() {
  const { slug } = useParams();
  const [report, setReport] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/reports/${slug}`).then((r) => {
      setReport(r.data);
      if (r.data.slug !== slug) navigate(`/research/${r.data.slug}`, { replace: true });
    }).catch(() => setNotFound(true));
  }, [slug, navigate]);

  if (notFound) return <div className="max-w-3xl mx-auto px-4 py-24 text-center" data-testid="report-not-found">Report not found.</div>;
  if (!report) return <div className="py-24 text-center text-fm-muted">Loading...</div>;

  const siteBase = process.env.REACT_APP_BACKEND_URL || "";
  const canonicalPath = `/research/${report.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: report.title,
      description: report.seo?.meta_description || report.short_excerpt || "",
      author: report.lead_author ? { "@type": "Person", name: report.lead_author } : { "@type": "Organization", name: "Fiscal Metrics" },
      publisher: { "@type": "Organization", name: "Fiscal Metrics", logo: { "@type": "ImageObject", url: `${siteBase}/apple-touch-icon.png` } },
      datePublished: report.publication_date || undefined,
      dateModified: report.updated_at || report.publication_date || undefined,
      image: report.cover_image ? [`${siteBase}/api/media/file/${report.cover_image}`] : undefined,
      mainEntityOfPage: `${siteBase}${canonicalPath}`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteBase },
        { "@type": "ListItem", position: 2, name: "Research", item: `${siteBase}/research` },
        { "@type": "ListItem", position: 3, name: report.title, item: `${siteBase}${canonicalPath}` },
      ],
    },
  ];

  const download = async (type = "full", overrideEmail = null) => {
    setBusy(true);
    try {
      const body = type === "sample" ? { type } : { type, email: overrideEmail };
      const { data } = await api.post(`/reports/${slug}/download-link`, body);
      window.location.href = `${process.env.REACT_APP_BACKEND_URL}${data.download_url}`;
    } catch (err) {
      const detail = formatApiError(err.response?.data?.detail);
      if (err.response?.status === 401) {
        toast.error("Please sign in to download this report.");
        navigate("/login");
      } else {
        toast.error(detail);
      }
    } finally {
      setBusy(false);
    }
  };

  const buy = () => navigate(`/checkout/${slug}`);

  const renderCta = () => {
    if (report.access_type === "free") {
      if (report.free_download_mode === "email_gated" && !user) {
        return (
          <div className="flex flex-col gap-2" data-testid="email-gated-download-form">
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Your email address" className="border border-fm-borderLight px-3 py-2 text-sm" />
            <button disabled={busy} onClick={() => download("full", email)} data-testid="get-free-report-cta" className="bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60">
              Get Free Report
            </button>
          </div>
        );
      }
      if (report.free_download_mode === "account_required" && !user) {
        return <Link to="/login" data-testid="sign-in-to-download-cta" className="block text-center bg-fm-ink text-white font-semibold py-3 hover:bg-fm-accent">Sign In to Download</Link>;
      }
      return (
        <button disabled={busy} onClick={() => download("full")} data-testid="download-free-report-cta" className="w-full bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark disabled:opacity-60 flex items-center justify-center gap-2">
          <Download size={16} /> Download Free Report
        </button>
      );
    }
    if (report.access_type === "premium") {
      if (!user) return <Link to="/login" data-testid="sign-in-to-download-cta" className="block text-center bg-fm-ink text-white font-semibold py-3 hover:bg-fm-accent">Sign In to Download</Link>;
      return (
        <button onClick={buy} data-testid="buy-report-cta" className="w-full bg-fm-accent text-white font-semibold py-3 hover:bg-fm-accentDark">
          Buy Report — ₹{(report.sale_price || report.regular_price)?.toLocaleString("en-IN")}
        </button>
      );
    }
    if (report.access_type === "members") {
      return <button disabled data-testid="access-with-membership-cta" className="w-full border border-fm-muted text-fm-muted font-semibold py-3 cursor-not-allowed">Access with Membership (Coming Soon)</button>;
    }
    if (report.access_type === "enterprise") {
      return <Link to={`/enterprise?report=${slug}`} data-testid="request-enterprise-access-cta" className="block text-center bg-fm-ink text-white font-semibold py-3 hover:bg-fm-accent">Request Enterprise Access</Link>;
    }
    return null;
  };

  return (
    <div data-testid="report-detail-page">
      <SEO
        title={report.seo?.meta_title || report.title}
        description={report.seo?.meta_description || report.short_excerpt}
        canonical={report.seo?.canonical_url || canonicalPath}
        ogImage={report.seo?.og_image || report.social_image || report.cover_image}
        ogTitle={report.seo?.og_title}
        ogDescription={report.seo?.og_description}
        twitterTitle={report.seo?.twitter_title}
        twitterDescription={report.seo?.twitter_description}
        type="article"
        noindex={report.seo?.noindex || report.allow_indexing === false}
        nofollow={report.seo?.nofollow}
        jsonLd={jsonLd}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-[1fr_340px] gap-12">
        <div>
          <nav className="text-xs text-fm-muted mb-4" aria-label="Breadcrumb">
            <Link to="/research" className="hover:text-fm-accent">Research</Link> / <span>{report.title}</span>
          </nav>
          <span className="text-xs font-bold uppercase tracking-widest text-fm-accent">{(report.primary_research_area || "").replace(/-/g, " ")}</span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl mt-3 leading-tight" data-testid="report-title">{report.title}</h1>
          {report.subtitle && <p className="text-lg text-fm-muted mt-3">{report.subtitle}</p>}
          <ShareBar url={`${process.env.REACT_APP_BACKEND_URL}/research/${report.slug}`} title={report.title} />
          <div className="editorial-divider my-6" />

          <div className="aspect-[16/9] bg-white border border-fm-borderLight flex items-center justify-center mb-10">
            {report.cover_image ? (
              <img src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${report.cover_image}`} alt={report.alt_text || report.title} className="w-full h-full object-cover grayscale" />
            ) : (
              <span className="font-serif text-3xl text-fm-ink/15">{report.title}</span>
            )}
          </div>

          <Section title="Executive Summary" body={report.executive_summary} />
          {report.key_findings?.length > 0 && (
            <div className="mb-10" data-testid="report-key-findings">
              <h2 className="font-serif text-2xl mb-4">Key Findings</h2>
              <ul className="grid gap-3">
                {report.key_findings.map((k, i) => (
                  <li key={i} className="flex gap-3 border-l-2 border-fm-accent pl-4 py-1"><span className="font-serif text-fm-ink/30 font-bold">0{i + 1}</span> {k}</li>
                ))}
              </ul>
            </div>
          )}
          {report.headline_statistics?.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 mb-10 border-t border-b border-fm-borderLight py-8">
              {report.headline_statistics.map((s, i) => (
                <div key={i}><div className="font-serif text-3xl text-fm-accent">{s.value}</div><div className="text-xs uppercase text-fm-muted mt-1">{s.label}</div></div>
              ))}
            </div>
          )}
          {report.table_of_contents?.length > 0 && (
            <div className="mb-10">
              <h2 className="font-serif text-2xl mb-4">Table of Contents</h2>
              <ol className="grid gap-2 text-sm list-decimal list-inside text-fm-ink/80">
                {report.table_of_contents.map((t, i) => <li key={i}>{t}</li>)}
              </ol>
            </div>
          )}
          <Section title="Full Description" body={report.full_description} />
          <Section title="Methodology" body={report.methodology} />
          <Section title="Survey Sample" body={report.survey_sample} />
          <Section title="Data Sources" body={report.data_sources} />
          <Section title="Research Limitations" body={report.limitations} />
          {report.suggested_citation && (
            <div className="bg-white border border-fm-borderLight p-6 mb-10 text-sm">
              <span className="text-xs uppercase tracking-widest text-fm-muted">Suggested Citation</span>
              <p className="mt-2 italic">{report.suggested_citation}</p>
            </div>
          )}
          <Section title="Disclaimer" body={report.disclaimer} />
        </div>

        <aside className="lg:sticky lg:top-24 self-start">
          <div className="bg-white border border-fm-borderLight p-6 flex flex-col gap-4" data-testid="report-access-panel">
            <AccessBadge type={report.access_type} className="self-start" />
            {renderCta()}
            {report.sample_pdf && (
              <button onClick={() => download("sample")} data-testid="view-sample-cta" className="flex items-center justify-center gap-2 text-sm border border-fm-ink py-2.5 hover:bg-fm-ink hover:text-white transition-colors">
                <FileText size={14} /> View Sample
              </button>
            )}
            <div className="flex items-center gap-2 text-xs text-fm-muted"><ShieldCheck size={13} /> Verified server-side before every download.</div>
            <dl className="grid gap-2 text-sm border-t border-fm-borderLight pt-4">
              <Meta label="Published" value={report.publication_date && new Date(report.publication_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })} />
              <Meta label="Author" value={report.lead_author} />
              <Meta label="Edition" value={report.edition} />
              <Meta label="Version" value={report.version} />
              <Meta label="Pages" value={report.page_count} />
              <Meta label="Language" value={report.language} />
              <Meta label="Coverage" value={report.geographic_coverage?.join(", ")} />
              {report.show_download_count && <Meta label="Downloads" value={report.download_count} />}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, body }) {
  if (!body) return null;
  return (
    <div className="mb-10">
      <h2 className="font-serif text-2xl mb-3">{title}</h2>
      <p className="leading-relaxed text-fm-ink/85 whitespace-pre-line">{body}</p>
    </div>
  );
}

function Meta({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-fm-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
