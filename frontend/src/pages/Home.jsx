import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileText } from "lucide-react";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import AccessBadge from "@/components/site/AccessBadge";
import ReportCard from "@/components/site/ReportCard";
import InsightCard from "@/components/site/InsightCard";

export default function Home() {
  const [featured, setFeatured] = useState(null);
  const [reports, setReports] = useState([]);
  const [areas, setAreas] = useState([]);
  const [insights, setInsights] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.get("/reports/featured").then((r) => setFeatured(r.data)).catch(() => {});
    api.get("/reports", { params: { sort: "newest", page_size: 12 } }).then((r) => setReports(r.data.items)).catch(() => {});
    api.get("/research-areas").then((r) => setAreas(r.data)).catch(() => {});
    api.get("/articles", { params: { page_size: 6 } }).then((r) => setInsights(r.data.items)).catch(() => {});
    api.get("/settings/public").then((r) => setSettings(r.data)).catch(() => {});
  }, []);

  const stats = [
    { label: "Reports Published", value: settings.reports_published },
    { label: "Surveys Completed", value: settings.surveys_completed },
    { label: "Professionals Surveyed", value: settings.professionals_surveyed },
    { label: "Sectors Covered", value: settings.sectors_covered },
    { label: "Countries Compared", value: settings.countries_compared },
    { label: "Data Points Analysed", value: settings.data_points_analysed },
  ];

  return (
    <div data-testid="homepage">
      <SEO title="Fiscal Metrics — Independent Fiscal and Institutional Intelligence" description="Independent research on the forces shaping India's economic and institutional future." canonical="/" />

      {/* Hero */}
      <section className="border-b border-fm-borderLight bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <span data-testid="hero-eyebrow" className="text-xs font-bold uppercase tracking-[0.15em] text-fm-accent">
              Independent Fiscal and Institutional Intelligence
            </span>
            <h1 data-testid="hero-heading" className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.05] mt-5 text-fm-ink">
              Fiscal Metrics
            </h1>
            <div className="editorial-divider my-6" />
            <p data-testid="hero-copy" className="text-lg lg:text-xl leading-relaxed text-fm-ink/85 max-w-2xl">
              Independent research on the forces shaping India&rsquo;s economic and institutional future. From tax policy, audit and cross-border regulation to sovereign risk, capital flows, global trade, fintech, ESG and professional services, Fiscal Metrics examines India through data, international comparisons and rigorous analytical frameworks.
            </p>
            <div className="flex flex-wrap gap-4 mt-9">
              <Link to="/research-areas" data-testid="hero-primary-cta" className="bg-fm-accent text-white font-semibold px-7 py-3.5 hover:bg-fm-accentDark transition-colors">
                Explore Research
              </Link>
              <Link to="/research" data-testid="hero-secondary-cta" className="border border-fm-ink text-fm-ink font-semibold px-7 py-3.5 hover:bg-fm-ink hover:text-white transition-colors">
                Browse Reports
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative aspect-square overflow-hidden">
              <img
                src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/1be78558-70d7-4733-926b-4d14ebde7a78`}
                alt="Financial district skyline"
                className="absolute inset-0 w-full h-full object-cover grayscale"
              />
              <div className="absolute inset-0 bg-fm-ink/80" />
              <div className="relative h-full flex flex-col justify-between p-10 text-white">
                <span className="text-xs uppercase tracking-widest text-white/60">Institutional Research</span>
                <div className="font-serif text-6xl lg:text-7xl leading-none flex items-center gap-3">
                  <img
                    src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/31fb9ab7-97f2-4be7-98e2-20531e79c824`}
                    alt=""
                    className="h-12 lg:h-14 w-auto"
                  />
                  F<span className="text-fm-accent">M</span><span className="text-orange-500">.</span>
                </div>
                <div className="text-sm text-white/70 leading-relaxed">
                  Rigorous, editorial, data-led research on India&rsquo;s fiscal and institutional landscape.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Flagship Report */}
      {featured && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20" data-testid="featured-report-section">
          <SectionHeading eyebrow="Flagship Report" title="Featured Research" />
          <div className="bg-white border border-fm-borderLight grid lg:grid-cols-2">
            <div className="aspect-[4/3] lg:aspect-auto bg-fm-bg flex items-center justify-center border-b lg:border-b-0 lg:border-r border-fm-borderLight">
              {featured.cover_image ? (
                <img src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${featured.cover_image}`} alt={featured.alt_text || featured.title} className="w-full h-full object-cover grayscale" />
              ) : (
                <span className="font-serif text-3xl text-fm-ink/15 px-10 text-center">{featured.title}</span>
              )}
            </div>
            <div className="p-8 lg:p-12 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <AccessBadge type={featured.access_type} />
                <span className="text-xs uppercase tracking-widest text-fm-accent font-bold">{(featured.primary_research_area || "").replace(/-/g, " ")}</span>
              </div>
              <h3 className="font-serif text-2xl lg:text-3xl text-fm-ink">{featured.title}</h3>
              {featured.subtitle && <p className="text-fm-muted">{featured.subtitle}</p>}
              <p className="text-sm text-fm-muted">{featured.publication_date ? new Date(featured.publication_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" }) : ""}</p>
              <p className="text-base leading-relaxed">{featured.short_excerpt}</p>
              {featured.key_findings?.length > 0 && (
                <ul className="grid gap-2 text-sm border-t border-fm-borderLight pt-4">
                  {featured.key_findings.slice(0, 3).map((k, i) => (
                    <li key={i} className="flex gap-2"><span className="text-fm-accent font-bold">0{i + 1}</span> {k}</li>
                  ))}
                </ul>
              )}
              <div className="flex gap-3 mt-3">
                <Link to={`/research/${featured.slug}`} data-testid="featured-view-report-cta" className="bg-fm-ink text-white font-semibold px-6 py-3 hover:bg-fm-accent transition-colors">
                  View Report
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Latest Reports */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20" data-testid="latest-reports-section">
        <SectionHeading eyebrow="Latest Research" title="Recent Reports" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {reports.map((r) => <ReportCard key={r.id} report={r} />)}
        </div>
        <div className="text-center mt-10">
          <Link to="/research" data-testid="view-all-research-cta" className="inline-flex items-center gap-2 border border-fm-ink px-7 py-3 font-semibold hover:bg-fm-ink hover:text-white transition-colors">
            View All Research <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Research Areas */}
      <section className="bg-white border-y border-fm-borderLight py-16 lg:py-20" data-testid="research-areas-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Coverage" title="Research Areas" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-fm-borderLight border border-fm-borderLight">
            {areas.map((a) => (
              <Link to={`/research-area/${a.slug}`} key={a.slug} data-testid={`research-area-card-${a.slug}`} className="bg-white p-6 flex flex-col gap-3 hover:bg-fm-bg transition-colors group">
                <h3 className="font-serif text-lg text-fm-ink group-hover:text-fm-accent transition-colors">{a.name}</h3>
                <p className="text-sm text-fm-muted line-clamp-3">{a.description}</p>
                <div className="mt-auto text-xs text-fm-muted pt-3 border-t border-fm-borderLight flex justify-between">
                  <span>{a.report_count || 0} Reports</span>
                  <span className="text-fm-accent font-semibold">View Research →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Research in Numbers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20" data-testid="research-in-numbers-section">
        <SectionHeading eyebrow="Demonstration Values" title="Research in Numbers" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center sm:text-left border-t-2 border-fm-ink pt-4">
              <div className="font-serif text-3xl lg:text-4xl text-fm-ink">{s.value ?? "—"}</div>
              <div className="text-xs uppercase tracking-wide text-fm-muted mt-2">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Latest Insights */}
      <section className="bg-white border-y border-fm-borderLight py-16 lg:py-20" data-testid="latest-insights-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Analysis" title="Latest Insights" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {insights.map((a) => <InsightCard key={a.id} article={a} />)}
          </div>
        </div>
      </section>

      {/* Methodology & Trust */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20" data-testid="methodology-section">
        <SectionHeading eyebrow="How We Work" title="Methodology and Trust" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {["Research Question", "Source Collection", "Data Validation", "Analytical Framework", "Review & Publication"].map((step, i) => (
            <div key={step} className="border-t-2 border-fm-accent pt-4">
              <span className="font-serif text-2xl text-fm-ink/30">0{i + 1}</span>
              <h4 className="font-serif text-lg mt-2">{step}</h4>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-6 mt-8 text-sm">
          <Link to="/methodology" className="underline hover:text-fm-accent">Methodology</Link>
          <Link to="/legal/editorial-standards" className="underline hover:text-fm-accent">Editorial Standards</Link>
          <Link to="/legal/source-and-citation-policy" className="underline hover:text-fm-accent">Source Policy</Link>
          <Link to="/legal/corrections-policy" className="underline hover:text-fm-accent">Corrections Policy</Link>
        </div>
      </section>

      {/* Enterprise Research */}
      <section className="bg-fm-ink text-white py-16 lg:py-20" data-testid="enterprise-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-xs uppercase tracking-widest text-fm-accent font-bold">For Organisations</span>
            <h2 className="font-serif text-3xl lg:text-4xl mt-3">Enterprise Research</h2>
            <p className="text-white/70 mt-4 leading-relaxed max-w-lg">
              Custom research, sponsored research with editorial independence, enterprise licences, data licensing, benchmark studies and industry surveys — built for organisations that need dedicated analytical depth.
            </p>
          </div>
          <div className="flex lg:justify-end">
            <Link to="/enterprise" data-testid="enterprise-cta" className="bg-fm-accent text-white font-semibold px-7 py-3.5 hover:bg-white hover:text-fm-ink transition-colors">
              Request Enterprise Access
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function SectionHeading({ eyebrow, title }) {
  return (
    <div className="mb-10">
      <div className="editorial-divider mb-3" />
      <span className="text-xs font-bold uppercase tracking-[0.15em] text-fm-accent">{eyebrow}</span>
      <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-fm-ink mt-2">{title}</h2>
    </div>
  );
}
