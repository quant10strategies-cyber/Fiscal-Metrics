import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import ReportCard from "@/components/site/ReportCard";

export default function ResearchAreaDetail() {
  const { slug } = useParams();
  const [area, setArea] = useState(null);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    api.get(`/research-areas/${slug}`).then((r) => setArea(r.data));
    api.get("/reports", { params: { research_area: slug, page_size: 24 } }).then((r) => setReports(r.data.items));
  }, [slug]);

  if (!area) return <div className="py-24 text-center text-fm-muted">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="research-area-detail-page">
      <SEO title={area.name} description={area.description} canonical={`/research-area/${area.slug}`} />
      <span className="text-xs font-bold uppercase tracking-widest text-fm-accent">Research Area</span>
      <h1 className="font-serif text-4xl mt-3">{area.name}</h1>
      <p className="text-fm-muted mt-3 max-w-2xl">{area.description}</p>
      <div className="editorial-divider my-6" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((r) => <ReportCard key={r.id} report={r} />)}
      </div>
      {reports.length === 0 && <p className="text-fm-muted py-10">No reports published in this area yet.</p>}
    </div>
  );
}
