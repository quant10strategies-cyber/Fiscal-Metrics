import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import ReportCard from "@/components/site/ReportCard";
import { SectionHeading } from "@/pages/Home";

export default function Research() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], total: 0, pages: 0 });
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);

  const page = parseInt(params.get("page") || "1");
  const q = params.get("q") || "";
  const research_area = params.get("research_area") || "";
  const year = params.get("year") || "";
  const access_type = params.get("access_type") || "";
  const sort = params.get("sort") || "newest";

  useEffect(() => {
    api.get("/research-areas").then((r) => setAreas(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = { page, sort, page_size: 12 };
    if (q) query.q = q;
    if (research_area) query.research_area = research_area;
    if (year) query.year = year;
    if (access_type) query.access_type = access_type;
    api.get("/reports", { params: query })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false));
  }, [page, q, research_area, year, access_type, sort]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.set("page", "1");
    setParams(next);
  };

  const years = Array.from({ length: 6 }, (_, i) => 2026 - i);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="research-library-page">
      <SEO title="All Research" description="Browse the complete Fiscal Metrics research library." canonical="/research" />
      <SectionHeading eyebrow="Report Library" title="All Research" />

      <div className="grid lg:grid-cols-[240px_1fr] gap-10">
        <aside className="flex flex-col gap-8">
          <div>
            <label className="text-xs uppercase tracking-widest text-fm-muted">Search</label>
            <input
              data-testid="research-search-input"
              defaultValue={q}
              onKeyDown={(e) => e.key === "Enter" && updateParam("q", e.target.value)}
              onBlur={(e) => updateParam("q", e.target.value)}
              placeholder="Keyword..."
              className="w-full mt-2 border border-fm-borderLight px-3 py-2 text-sm bg-white"
            />
          </div>
          <FilterGroup label="Research Area" testId="filter-research-area">
            <select data-testid="filter-research-area-select" value={research_area} onChange={(e) => updateParam("research_area", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 text-sm bg-white">
              <option value="">All Areas</option>
              {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select>
          </FilterGroup>
          <FilterGroup label="Year" testId="filter-year">
            <select data-testid="filter-year-select" value={year} onChange={(e) => updateParam("year", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 text-sm bg-white">
              <option value="">All Years</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </FilterGroup>
          <FilterGroup label="Access Type" testId="filter-access-type">
            <select data-testid="filter-access-type-select" value={access_type} onChange={(e) => updateParam("access_type", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 text-sm bg-white">
              <option value="">All</option>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
              <option value="members">Members Only</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </FilterGroup>
          <FilterGroup label="Sort By" testId="filter-sort">
            <select data-testid="filter-sort-select" value={sort} onChange={(e) => updateParam("sort", e.target.value)} className="w-full border border-fm-borderLight px-3 py-2 text-sm bg-white">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="featured">Featured</option>
              <option value="price">Price</option>
              <option value="relevance">Relevance</option>
            </select>
          </FilterGroup>
        </aside>

        <div>
          {loading ? (
            <p className="text-fm-muted">Loading reports...</p>
          ) : data.items.length === 0 ? (
            <div data-testid="research-empty-state" className="text-center py-20 border border-fm-borderLight bg-white">
              <p className="text-fm-muted">No reports match your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="research-results-grid">
              {data.items.map((r) => <ReportCard key={r.id} report={r} />)}
            </div>
          )}

          {data.pages > 1 && (
            <nav className="flex justify-center gap-2 mt-10" aria-label="Pagination" data-testid="research-pagination">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((p) => {
                const next = new URLSearchParams(params);
                next.set("page", String(p));
                return (
                  <Link
                    key={p}
                    to={`/research?${next.toString()}`}
                    data-testid={`pagination-page-${p}`}
                    className={`w-9 h-9 flex items-center justify-center text-sm border ${p === page ? "bg-fm-ink text-white border-fm-ink" : "border-fm-borderLight hover:border-fm-ink"}`}
                  >
                    {p}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ label, testId, children }) {
  return (
    <div data-testid={testId}>
      <label className="text-xs uppercase tracking-widest text-fm-muted">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  );
}
