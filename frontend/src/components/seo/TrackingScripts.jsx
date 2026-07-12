import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import api from "@/lib/api";

/**
 * Single source of truth for all third-party tracking/verification scripts.
 * Reads from admin-controlled site settings (GET /api/settings/public) so nothing
 * is hardcoded per-component. Each script only renders if its ID is configured.
 */
export default function TrackingScripts() {
  const [s, setS] = useState({});

  useEffect(() => {
    api.get("/settings/public").then((r) => setS(r.data)).catch(() => {});
  }, []);

  return (
    <Helmet>
      {s.gsc_verification && <meta name="google-site-verification" content={s.gsc_verification} />}
      {s.bing_verification && <meta name="msvalidate.01" content={s.bing_verification} />}

      {s.ga4_id && <script async src={`https://www.googletagmanager.com/gtag/js?id=${s.ga4_id}`} />}
      {s.ga4_id && (
        <script>{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${s.ga4_id}');`}</script>
      )}

      {s.gtm_id && (
        <script>{`(function(w,d,sc,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(sc)[0],j=d.createElement(sc),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${s.gtm_id}');`}</script>
      )}

      {s.clarity_id && (
        <script>{`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${s.clarity_id}");`}</script>
      )}

      {s.meta_pixel_enabled && s.meta_pixel_id && (
        <script>{`!function(f,b,e,v,n,t,sc){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;sc=b.getElementsByTagName(e)[0];sc.parentNode.insertBefore(t,sc)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${s.meta_pixel_id}');fbq('track','PageView');`}</script>
      )}

      {s.linkedin_insight_enabled && s.linkedin_insight_id && (
        <script>{`_linkedin_partner_id="${s.linkedin_insight_id}";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push(_linkedin_partner_id);(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var sc=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";sc.parentNode.insertBefore(b,sc);})(window.lintrk);`}</script>
      )}
    </Helmet>
  );
}
