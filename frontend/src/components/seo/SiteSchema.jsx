import { Helmet } from "react-helmet-async";

/**
 * Site-wide Organization + WebSite (with SearchAction) structured data.
 * Rendered once via PublicLayout so it is present on every public page.
 */
export default function SiteSchema() {
  const siteBase = process.env.REACT_APP_BACKEND_URL || "";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Fiscal Metrics",
      url: siteBase,
      logo: `${siteBase}/apple-touch-icon.png`,
      description: "Independent research on the forces shaping India's economic and institutional future.",
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Fiscal Metrics",
      url: siteBase,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteBase}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
  return (
    <Helmet>
      {jsonLd.map((schema, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(schema)}</script>
      ))}
    </Helmet>
  );
}
