import { Helmet } from "react-helmet-async";

export default function SEO({
  title, description, canonical, noindex = false, nofollow = false,
  ogImage, ogTitle, ogDescription, twitterTitle, twitterDescription,
  type = "website", jsonLd,
}) {
  const siteBase = process.env.REACT_APP_BACKEND_URL || "";
  const fullTitle = title ? `${title} | Fiscal Metrics` : "Fiscal Metrics — Independent Fiscal and Institutional Intelligence";
  const ogImageUrl = ogImage ? (ogImage.startsWith("http") ? ogImage : `${siteBase}/api/media/file/${ogImage}`) : null;
  const canonicalUrl = canonical ? (canonical.startsWith("http") ? canonical : `${siteBase}${canonical}`) : null;
  const robotsContent = `${noindex ? "noindex" : "index"}, ${nofollow ? "nofollow" : "follow"}`;
  const schemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <meta name="robots" content={robotsContent} />
      <meta property="og:title" content={ogTitle || fullTitle} />
      {(ogDescription || description) && <meta property="og:description" content={ogDescription || description} />}
      <meta property="og:type" content={type} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {ogImageUrl && <meta property="og:image" content={ogImageUrl} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={twitterTitle || ogTitle || fullTitle} />
      {(twitterDescription || ogDescription || description) && <meta name="twitter:description" content={twitterDescription || ogDescription || description} />}
      {ogImageUrl && <meta name="twitter:image" content={ogImageUrl} />}
      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(schema)}</script>
      ))}
    </Helmet>
  );
}
