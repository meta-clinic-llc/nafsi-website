const nextConfig = {
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  outputFileTracingIncludes: { "/*": ["./content/**/*.html", "./content/*.json"] },
  devIndicators: false,
};

export default nextConfig;
