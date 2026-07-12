import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";

export default function ResearchAreas() {
  const [areas, setAreas] = useState([]);
  useEffect(() => { api.get("/research-areas").then((r) => setAreas(r.data)); }, []);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="research-areas-page">
      <SEO title="Research Areas" description="Fiscal Metrics research areas of coverage." canonical="/research-areas" />
      <SectionHeading eyebrow="Coverage" title="Research Areas" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-fm-borderLight border border-fm-borderLight">
        {areas.map((a) => (
          <Link to={`/research-area/${a.slug}`} key={a.slug} className="bg-white p-6 flex flex-col gap-3 hover:bg-fm-bg transition-colors group">
            <h3 className="font-serif text-lg group-hover:text-fm-accent">{a.name}</h3>
            <p className="text-sm text-fm-muted line-clamp-3">{a.description}</p>
            <div className="mt-auto text-xs text-fm-muted pt-3 border-t border-fm-borderLight">{a.report_count || 0} Reports</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
