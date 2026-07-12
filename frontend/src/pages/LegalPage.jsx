import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";

export default function LegalPage({ slugOverride }) {
  const params = useParams();
  const slug = slugOverride || params.slug;
  const [page, setPage] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setPage(null);
    api.get(`/pages/${slug}`).then((r) => setPage(r.data)).catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) return <div className="max-w-3xl mx-auto px-4 py-24 text-center">Page not found.</div>;
  if (!page) return <div className="py-24 text-center text-fm-muted">Loading...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14" data-testid="legal-page">
      <SEO title={page.title} description={page.seo?.meta_description} canonical={`/legal/${page.slug}`} noindex={page.noindex} />
      <h1 className="font-serif text-3xl sm:text-4xl mb-6">{page.title}</h1>
      <div className="editorial-divider mb-8" />
      <div className="prose max-w-none leading-relaxed text-fm-ink/85" dangerouslySetInnerHTML={{ __html: page.content_html }} />
    </div>
  );
}
