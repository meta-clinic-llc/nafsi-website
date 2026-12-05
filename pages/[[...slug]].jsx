import NextHead from "next/head";
import * as Site from "../components/site/index.js";
import * as Content from "../components/content/index.js";
import * as Templates from "../components/templates/index.js";
import { isMobileAgent } from "../lib/device.mjs";
import { loadPage, resolve } from "../lib/pages.mjs";
import { prepareProfileRatings } from "../lib/profile-ratings.mjs";
import { reactProps } from "../lib/html-attrs.mjs";

export const config = { unstable_runtimeJS: false };

function Layout({ items, page }) {
  return items.map((item, i) => {
    if (item.content) {
      if (page.template) {
        const Template = Templates[page.template];
        return <Template key={i} p={{ ...page.facts, ...page.data }} />;
      }
      const Main = Content[page.content];
      return <Main key={i} />;
    }
    if (item.wrap) return <div key={i} {...reactProps(item.wrap)}><Layout items={item.items} page={page} /></div>;
    const Chunk = Site[item.chunk];
    return <Chunk key={i} p={page.facts} />;
  });
}

export default function Page({ page }) {
  return (
    <>
      <NextHead>
        <meta name="viewport" content={page.document.viewport} key="viewport" />
      </NextHead>
      <Layout items={page.layout} page={page} />
    </>
  );
}

export async function getServerSideProps({ req, res, resolvedUrl }) {
  const url = new URL(resolvedUrl, "http://local");
  const found = resolve(url.pathname, url.searchParams);
  if (found.redirect) return { redirect: { destination: found.redirect + url.search, statusCode: 301 } };
  if (!found.key) return { notFound: true };
  const page = prepareProfileRatings(await loadPage(found.key));
  if (found.path) {
    // The not-found page echoes the requested path (newsletter referrer fields).
    page.facts.path = found.path;
    page.facts.pathUpper = found.path.replace(/%[0-9a-f]{2}/g, m => m.toUpperCase());
  }
  res.statusCode = found.status;
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Vary", "User-Agent");
  return { props: { page, mobile: isMobileAgent(req.headers["user-agent"]) } };
}
