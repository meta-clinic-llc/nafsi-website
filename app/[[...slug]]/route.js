import { resolvePage, renderPage } from "../../lib/site.mjs";
import { requestUrl } from "../../lib/request-url.mjs";

export const runtime = "nodejs";

export async function GET(request) {
  const address = requestUrl(request);
  let page;
  try {
    page = resolvePage(address);
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return new Response("Bad request", { status: 400 });
  }

  if (page.redirect) {
    const destination = new URL(page.redirect, address.origin);
    for (const [name, value] of address.searchParams) {
      if (page.dropId && name === "id") continue;
      if (!destination.searchParams.has(name) && !["p", "page_id"].includes(name)) {
        destination.searchParams.append(name, value);
      }
    }
    return Response.redirect(destination, 301);
  }

  const missing = resolvePage(new URL("/404-preview/", address.origin));
  const userAgent = request.headers.get("user-agent") ?? "";
  const mobile = page.mobileFilename && /\b(?:Mobile|Android|iPhone|iPod|IEMobile|Opera Mini)\b/i.test(userAgent);
  const filename = mobile ? page.mobileFilename : page.filename ?? missing.filename;
  const html = filename
    ? await renderPage(filename, address.origin, page)
    : '<!doctype html><html lang="en"><title>Page not found | Nafsi Health</title><h1>Page not found</h1><a href="/">Home</a></html>';
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (page.mobileFilename) headers.Vary = "User-Agent";
  return new Response(html, {
    status: page.status ?? (page.filename ? 200 : 404),
    headers,
  });
}
