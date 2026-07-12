import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import InsightCard from "@/components/site/InsightCard";
import { SectionHeading } from "@/pages/Home";

export default function Insights() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], pages: 0 });
  const page = parseInt(params.get("page") || "1");

  useEffect(() => {
    api.get("/articles", { params: { page, page_size: 9 } }).then((r) => setData(r.data));
  }, [page]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="insights-page">
      <SEO title="Insights" description="Data-led articles from Fiscal Metrics Research." canonical="/insights" />
      <SectionHeading eyebrow="Analysis" title="All Insights" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.items.map((a) => <InsightCard key={a.id} article={a} />)}
      </div>
      {data.pages > 1 && (
        <nav className="flex justify-center gap-2 mt-10">
          {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setParams({ page: String(p) })} className={`w-9 h-9 text-sm border ${p === page ? "bg-fm-ink text-white" : "border-fm-borderLight"}`}>{p}</button>
          ))}
        </nav>
      )}
    </div>
  );
}
