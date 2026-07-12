import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import ReportCard from "@/components/site/ReportCard";
import InsightCard from "@/components/site/InsightCard";

export default function AuthorDetail() {
  const { slug } = useParams();
  const [author, setAuthor] = useState(null);
  useEffect(() => { api.get(`/authors/${slug}`).then((r) => setAuthor(r.data)); }, [slug]);
  if (!author) return <div className="py-24 text-center text-fm-muted">Loading...</div>;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="author-detail-page">
      <SEO title={author.name} description={author.bio} canonical={`/author/${author.slug}`} />
      <h1 className="font-serif text-4xl">{author.name}</h1>
      <p className="text-fm-accent text-sm font-bold uppercase tracking-widest mt-2">{author.title}</p>
      <p className="text-fm-muted max-w-2xl mt-4">{author.bio}</p>
      <div className="editorial-divider my-8" />
      {author.reports?.length > 0 && (
        <>
          <h2 className="font-serif text-2xl mb-4">Reports</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">{author.reports.map((r) => <ReportCard key={r.id} report={r} />)}</div>
        </>
      )}
      {author.articles?.length > 0 && (
        <>
          <h2 className="font-serif text-2xl mb-4">Insights</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{author.articles.map((a) => <InsightCard key={a.id} article={a} />)}</div>
        </>
      )}
    </div>
  );
}
