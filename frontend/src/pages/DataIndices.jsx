import { useEffect, useState } from "react";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import ReportCard from "@/components/site/ReportCard";
import { SectionHeading } from "@/pages/Home";

export default function DataIndices() {
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.get("/reports", { params: { research_area: "surveys-benchmarks-indices", page_size: 24 } }).then((r) => setReports(r.data.items));
    api.get("/settings/public").then((r) => setSettings(r.data));
  }, []);

  const stats = [
    { label: "Surveys Completed", value: settings.surveys_completed },
    { label: "Countries Compared", value: settings.countries_compared },
    { label: "Data Points Analysed", value: settings.data_points_analysed },
    { label: "Sectors Covered", value: settings.sectors_covered },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="data-indices-page">
      <SEO title="Data & Indices" description="Proprietary surveys, benchmarks and indices from Fiscal Metrics." canonical="/data-indices" />
      <SectionHeading eyebrow="Proprietary Data" title="Data & Indices" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-14">
        {stats.map((s) => (
          <div key={s.label} className="border-t-2 border-fm-ink pt-4">
            <div className="font-serif text-3xl">{s.value ?? "—"}</div>
            <div className="text-xs uppercase text-fm-muted mt-2">{s.label}</div>
          </div>
        ))}
      </div>
      <h2 className="font-serif text-2xl mb-6">Surveys, Benchmarks & Indices</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((r) => <ReportCard key={r.id} report={r} />)}
      </div>
    </div>
  );
}
