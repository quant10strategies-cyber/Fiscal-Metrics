import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import SEO from "@/components/seo/SEO";
import { SectionHeading } from "@/pages/Home";

export default function Team() {
  const [authors, setAuthors] = useState([]);
  useEffect(() => { api.get("/authors").then((r) => setAuthors(r.data)); }, []);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" data-testid="team-page">
      <SEO title="Research Team" description="The Fiscal Metrics Research team." canonical="/team" />
      <SectionHeading eyebrow="People" title="Research Team" />
      <p className="text-fm-muted max-w-2xl mb-10">All reports and articles are published in the name of Fiscal Metrics Research, our institutional research desk.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {authors.map((a) => (
          <Link to={`/author/${a.slug}`} key={a.slug} className="bg-white border border-fm-borderLight p-6 hover:border-fm-ink transition-colors">
            <h3 className="font-serif text-lg">{a.name}</h3>
            <p className="text-sm text-fm-muted mt-1">{a.title}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
