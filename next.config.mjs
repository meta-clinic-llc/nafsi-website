const nextConfig = {
  // Separate build directories let a verification server keep running during development.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  // Audit stays out of search engines, including static files and route handlers.
  // Remove this only as part of the separately approved launch procedure.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  outputFileTracingIncludes: { "/*": ["./content/site/**/*.json"] },
  devIndicators: false,
};

export default nextConfig;
