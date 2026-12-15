import { withPayload } from '@payloadcms/next/withPayload';

const nextConfig = {
  // Separate build directories let a verification server keep running during development.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  agentRules: false,
  skipTrailingSlashRedirect: true,
  trailingSlash: true,
  async rewrites() {
    return { beforeFiles: [
      // Only local image and video files. No WordPress server is contacted.
      { source: '/media/uploads/:year(\\d{4})/:month(\\d{2})/:asset([^/]+\\.(?:avif|webp|png|jpe?g|gif|svg|mp4))', destination: '/wp-content/uploads/:year/:month/:asset' },
      { source: '/ar/%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D9%84%D8%AC%D9%88%D9%86/:path*', destination: '/ar/therapists/:path*' },
      { source: '/ar/المعالجون/:path*', destination: '/ar/therapists/:path*' },
    ] };
  },
  // Audit stays out of search engines, including static files and route handlers.
  // Remove this only as part of the separately approved launch procedure.
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      // Development may serve missing Next tooling manifests as JSON; browsers
      // reject those scripts with nosniff. Enforce it on production responses.
      ...(process.env.NODE_ENV === "production" ? [{ key: "X-Content-Type-Options", value: "nosniff" }] : []),
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ...(process.env.NAFSI_HTTPS_DEPLOYMENT === "true" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }, ...['/vendor/:path*', '/media/:path*', '/wp-content/:path*'].map(source => ({ source, headers: [
      { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
    ] }))];
  },
  outputFileTracingIncludes: { "/*": ["./content/site/**/*.json"] },
  outputFileTracingExcludes: { '**/*': ['./.env*', './.cms/**/*', './.migration/**/*', './.next-*/**/*'] },
  devIndicators: false,
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
