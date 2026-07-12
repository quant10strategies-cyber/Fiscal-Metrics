import { Link } from "react-router-dom";

export default function InsightCard({ article }) {
  return (
    <Link
      to={`/insights/${article.slug}`}
      data-testid={`insight-card-${article.slug}`}
      className="group flex flex-col bg-fm-bg border-t-2 border-fm-ink hover:border-fm-accent transition-colors duration-200"
    >
      <div className="aspect-[16/10] bg-white overflow-hidden flex items-center justify-center">
        {article.featured_image ? (
          <img
            src={`${process.env.REACT_APP_BACKEND_URL}/api/media/file/${article.featured_image}`}
            alt={article.image_alt_text || article.title}
            loading="lazy"
            className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-500"
          />
        ) : (
          <span className="font-serif text-2xl text-fm-ink/15 px-6 text-center">{article.title}</span>
        )}
      </div>
      <div className="flex flex-col gap-2 p-5">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-fm-accent">{(article.research_area || "").replace(/-/g, " ")}</span>
        <h3 className="font-serif text-lg leading-snug text-fm-ink group-hover:underline">{article.title}</h3>
        {article.excerpt && <p className="text-sm text-fm-muted line-clamp-2">{article.excerpt}</p>}
        <div className="flex items-center gap-2 text-xs text-fm-muted pt-2">
          <span>{article.author}</span>
          <span>·</span>
          <span>{article.publication_date ? new Date(article.publication_date).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }) : ""}</span>
          <span>·</span>
          <span>{article.reading_time || 5} min read</span>
        </div>
      </div>
    </Link>
  );
}
