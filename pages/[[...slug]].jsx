import NextHead from "next/head";
import * as Site from "../components/site/index.js";
import * as Content from "../components/content/index.js";
import { isMobileAgent } from "../lib/device.mjs";
import { loadPage, routeKey } from "../lib/pages.mjs";
import { reactProps } from "../lib/html-attrs.mjs";

export const config = { unstable_runtimeJS: false };

function Layout({ items, page }) {
  return items.map((item, i) => {
    if (item.content) {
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
  const key = routeKey(url.pathname, url.searchParams);
  if (!key) return { notFound: true };
  const page = await loadPage(key);
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Vary", "User-Agent");
  return { props: { page, mobile: isMobileAgent(req.headers["user-agent"]) } };
}
