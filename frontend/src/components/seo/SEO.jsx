import { Helmet } from "react-helmet-async";

export default function SEO({ title, description, canonical, noindex = false, ogImage, type = "website" }) {
  const siteBase = process.env.REACT_APP_BACKEND_URL || "";
  const fullTitle = title ? `${title} | Fiscal Metrics` : "Fiscal Metrics — Independent Fiscal and Institutional Intelligence";
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {canonical && <link rel="canonical" href={`${siteBase}${canonical}`} />}
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:type" content={type} />
      {ogImage && <meta property="og:image" content={ogImage} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
    </Helmet>
  );
}
