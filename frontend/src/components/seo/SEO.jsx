import { Helmet } from "react-helmet-async";

export default function SEO({ title, description, canonical, noindex = false, ogImage, type = "website" }) {
  const siteBase = process.env.REACT_APP_BACKEND_URL || "";
  const fullTitle = title ? `${title} | Fiscal Metrics` : "Fiscal Metrics — Independent Fiscal and Institutional Intelligence";
  const ogImageUrl = ogImage ? (ogImage.startsWith("http") ? ogImage : `${siteBase}/api/media/file/${ogImage}`) : null;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {canonical && <link rel="canonical" href={`${siteBase}${canonical}`} />}
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:type" content={type} />
      {canonical && <meta property="og:url" content={`${siteBase}${canonical}`} />}
      {ogImageUrl && <meta property="og:image" content={ogImageUrl} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      {ogImageUrl && <meta name="twitter:image" content={ogImageUrl} />}
    </Helmet>
  );
}
