const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {
  app.use(
    ["/robots.txt", "/sitemap.xml", "/sitemap-pages.xml", "/sitemap-reports.xml", "/sitemap-insights.xml", "/sitemap-research-areas.xml", "/sitemap-authors.xml"],
    createProxyMiddleware({
      target: "http://localhost:8001",
      changeOrigin: true,
    })
  );
};
