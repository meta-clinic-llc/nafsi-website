const nextConfig = {
  // Separate build directories let a verification server keep running during development.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  outputFileTracingIncludes: { "/*": ["./content/site/**/*.json"] },
  devIndicators: false,
};

export default nextConfig;
