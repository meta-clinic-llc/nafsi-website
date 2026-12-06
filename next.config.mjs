const nextConfig = {
  // Separate build directories let a verification server keep running during development.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  // Audit stays out of search engines, including static files and route handlers.
  // Remove this only as part of the separately approved launch procedure.
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      // Development may serve missing Next tooling manifests as JSON; browsers
      // reject those scripts with nosniff. Enforce it on production responses.
      ...(process.env.NODE_ENV === "production" ? [{ key: "X-Content-Type-Options", value: "nosniff" }] : []),
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
  outputFileTracingIncludes: { "/*": ["./content/site/**/*.json"] },
  devIndicators: false,
};

export default nextConfig;
