const { createProxyMiddleware } = require("http-proxy-middleware");
const http = require("http");

const BOT_UA_REGEX = /googlebot|bingbot|yandex|duckduckbot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|redditbot|applebot|pinterest|embedly|quora link preview|w3c_validator|bot|crawler|spider/i;

const PRERENDER_PATH_REGEX = /^\/(|research|research\/[^/]+|insights|insights\/[^/]+|research-area\/[^/]+|research-areas|about|methodology|team|pricing|author\/[^/]+|legal\/[^/]+)$/;

const KNOWN_APP_PATHS_REGEX = /^\/(login|register|verify-email|forgot-password|reset-password|account|checkout\/[^/]+|payment-success|payment-pending|payment-failure|cart|enterprise|newsletter|contact|search|admin.*|api\/.*|static\/.*|favicon.*|apple-touch-icon.*|manifest\.json|robots\.txt|sitemap.*\.xml)/;

module.exports = function (app) {
  app.use(
    ["/robots.txt", "/sitemap.xml", "/sitemap-pages.xml", "/sitemap-reports.xml", "/sitemap-insights.xml", "/sitemap-research-areas.xml", "/sitemap-authors.xml"],
    createProxyMiddleware({
      target: "http://localhost:8001",
      changeOrigin: true,
    })
  );

  // Dynamic rendering: serve bots/crawlers a minimal, fully server-rendered HTML
  // page (with correct <title>, meta tags, canonical, JSON-LD and status code)
  // for known public content paths, since the CRA SPA cannot provide this at
  // the raw-HTTP level. Real browsers are untouched and always get the full app.
  // Genuinely unknown paths (not a real app route) are also routed through so
  // bots receive a true HTTP 404 instead of the SPA's soft-404 200 response.
  app.use((req, res, next) => {
    const ua = req.headers["user-agent"] || "";
    const isBot = BOT_UA_REGEX.test(ua);
    const isPrerenderable = PRERENDER_PATH_REGEX.test(req.path);
    const isKnownAppPath = KNOWN_APP_PATHS_REGEX.test(req.path);
    if (req.method === "GET" && isBot && (isPrerenderable || !isKnownAppPath)) {
      const target = `http://localhost:8001/api/prerender?path=${encodeURIComponent(req.path)}`;
      http
        .get(target, (backendRes) => {
          res.status(backendRes.statusCode);
          res.set("Content-Type", "text/html; charset=utf-8");
          Object.entries(backendRes.headers).forEach(([k, v]) => {
            if (k.toLowerCase() === "location") res.set("Location", v);
          });
          backendRes.pipe(res);
        })
        .on("error", () => next());
      return;
    }
    next();
  });
};

