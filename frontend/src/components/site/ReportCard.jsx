import { Link } from "react-router-dom";
import AccessBadge from "@/components/site/AccessBadge";
import { FileText } from "lucide-react";

export default function ReportCard({ report }) {
  const price = report.sale_price || report.regular_price;
  return (
    <Link
      to={`/research/${report.slug}`}
      data-testid={`report-card-${report.slug}`}
      className="group flex flex-col bg-white border border-fm-borderLight hover:border-fm-ink transition-colors duration-200"
    >
      <div className="aspect-[4/3] bg-fm-bg overflow-hidden border-b border-fm-borderLight flex items-center justify-center relative">
        {report.cover_image ? (
          <img
            src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${report.cover_image}`}
            alt={report.alt_text || report.title}
            loading="lazy"
            className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-500"
          />
        ) : (
          <span className="font-serif text-3xl text-fm-ink/20 px-6 text-center">{report.title}</span>
        )}
        <div className="absolute top-3 left-3">
          <AccessBadge type={report.access_type} />
        </div>
      </div>
      <div className="flex flex-col gap-2 p-5 flex-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-fm-accent">{(report.primary_research_area || "").replace(/-/g, " ")}</span>
        <h3 className="font-serif text-lg leading-snug text-fm-ink group-hover:underline">{report.title}</h3>
        {report.short_excerpt && <p className="text-sm text-fm-muted line-clamp-2">{report.short_excerpt}</p>}
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-fm-muted border-t border-fm-borderLight">
          <span>{report.publication_date ? new Date(report.publication_date).toLocaleDateString("en-IN", { year: "numeric", month: "short" }) : ""}</span>
          <span className="flex items-center gap-1">
            {report.full_pdf && <FileText size={13} />}
            {report.access_type === "premium" && price ? `₹${price.toLocaleString("en-IN")}` : ""}
          </span>
        </div>
      </div>
    </Link>
  );
}
