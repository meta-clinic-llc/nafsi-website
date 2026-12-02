export default { poweredByHeader: false, devIndicators: false, async headers() { return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}]; } };
