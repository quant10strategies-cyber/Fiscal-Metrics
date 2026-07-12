import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import AccessBadge from "@/components/site/AccessBadge";
import ShareBar from "@/components/site/ShareBar";

export default function InsightDetail() {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [report, setReport] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.get(`/articles/${slug}`).then((r) => setArticle(r.data)).catch(() => setNotFound(true));
  }, [slug]);

  useEffect(() => {
    if (article?.related_report) {
      api.get(`/reports/${article.related_report}`).then((r) => setReport(r.data)).catch(() => {});
    }
  }, [article]);

  if (notFound) return <div className="max-w-3xl mx-auto px-4 py-24 text-center">Article not found.</div>;
  if (!article) return <div className="py-24 text-center text-fm-muted">Loading...</div>;

  const ctaLabel = {
    free: "Download Free Report", premium: "Buy Report", members: "Access with Membership", enterprise: "Request Enterprise Access",
  };

  return (
    <div data-testid="insight-detail-page">
      <SEO title={article.title} description={article.seo?.meta_description || article.excerpt} canonical={`/insights/${article.slug}`} ogImage={article.social_image || article.featured_image} type="article" noindex={article.seo?.noindex} />
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <nav className="text-xs text-fm-muted mb-4"><Link to="/insights" className="hover:text-fm-accent">Insights</Link> / <span>{article.title}</span></nav>
        <span className="text-xs font-bold uppercase tracking-widest text-fm-accent">{(article.research_area || "").replace(/-/g, " ")}</span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl mt-3 leading-tight" data-testid="article-title">{article.title}</h1>
        {article.subtitle && <p className="text-lg text-fm-muted mt-3">{article.subtitle}</p>}
        <div className="flex items-center gap-2 text-sm text-fm-muted mt-4">
          <span>{article.author}</span><span>·</span>
          <span>{article.publication_date && new Date(article.publication_date).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</span>
          <span>·</span><span>{article.reading_time} min read</span>
        </div>
        <ShareBar url={`${process.env.REACT_APP_BACKEND_URL}/insights/${article.slug}`} title={article.title} />

        {report && (
          <div className="bg-white border-l-4 border-fm-accent p-5 my-8" data-testid="related-report-banner">
            <p className="text-sm">This analysis is based on the Fiscal Metrics report: <Link to={`/research/${report.slug}`} className="font-semibold underline">{report.title}</Link></p>
            <Link to={`/research/${report.slug}`} className="inline-block mt-3 bg-fm-ink text-white text-sm font-semibold px-5 py-2 hover:bg-fm-accent">{ctaLabel[report.access_type] || "View Report"}</Link>
          </div>
        )}

        {article.featured_image && (
          <img src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${article.featured_image}`} alt={article.image_alt_text || article.title} className="w-full aspect-[16/9] object-cover my-8 grayscale" />
        )}

        <div className="drop-cap prose prose-lg max-w-none leading-relaxed" data-testid="article-body" dangerouslySetInnerHTML={{ __html: article.body_html }} />

        {article.key_findings?.length > 0 && (
          <div className="my-8 bg-fm-bg p-6 border-t border-fm-ink">
            <h2 className="font-serif text-xl mb-3">Key Findings</h2>
            <ul className="grid gap-2 text-sm">{article.key_findings.map((k, i) => <li key={i}>• {k}</li>)}</ul>
          </div>
        )}

        {article.sources?.length > 0 && (
          <div className="mt-8 text-sm text-fm-muted border-t border-fm-borderLight pt-4">
            <h3 className="uppercase text-xs tracking-widest mb-2">Sources</h3>
            <ul className="grid gap-1">{article.sources.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
        {article.disclaimer && <p className="text-xs text-fm-muted mt-6">{article.disclaimer}</p>}
      </article>
    </div>
  );
}
