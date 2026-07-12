import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";

const TYPE_LABEL = { report: "Report", insight: "Insight", research_area: "Research Area", author: "Author" };
const TYPE_PATH = { report: "/research/", insight: "/insights/", research_area: "/research-area/", author: "/author/" };

export default function SearchResults() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [data, setData] = useState({ items: [], total: 0, empty: false });
  const [query, setQuery] = useState(q);

  useEffect(() => {
    if (q) api.get("/search", { params: { q } }).then((r) => setData(r.data));
  }, [q]);

  const submit = (e) => {
    e.preventDefault();
    setParams({ q: query });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14" data-testid="search-results-page">
      <SEO title={`Search: ${q}`} noindex canonical="/search" />
      <form onSubmit={submit} className="mb-10">
        <input data-testid="search-results-input" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full border-b-2 border-fm-ink font-serif text-2xl py-3 bg-transparent focus:outline-none" placeholder="Search Fiscal Metrics..." />
      </form>
      {q && <p className="text-sm text-fm-muted mb-6">{data.total} results for "{q}"</p>}
      {data.empty ? (
        <div className="text-center py-16 border border-fm-borderLight bg-white" data-testid="search-empty-state">
          <p className="text-fm-muted">No results found. Try a different keyword or check spelling.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {data.items.map((item, i) => (
            <Link to={`${TYPE_PATH[item.type]}${item.slug}`} key={i} data-testid={`search-result-${i}`} className="bg-white border border-fm-borderLight p-5 flex items-center justify-between hover:border-fm-ink transition-colors">
              <div>
                <span className="text-xs uppercase tracking-widest text-fm-accent font-bold">{TYPE_LABEL[item.type]}</span>
                <h3 className="font-serif text-lg mt-1">{item.title}</h3>
              </div>
              {item.publication_date && <span className="text-xs text-fm-muted">{new Date(item.publication_date).getFullYear()}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
