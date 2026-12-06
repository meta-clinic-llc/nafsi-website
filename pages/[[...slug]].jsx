import NextHead from "next/head";
import * as Site from "../components/site/index.js";
import * as Content from "../components/content/index.js";
import * as Templates from "../components/templates/index.js";
import { isMobileAgent } from "../lib/device.mjs";
import { hasTherapistProfile, loadPage, resolve } from "../lib/pages.mjs";
import { prepareProfileRatings } from "../lib/profile-ratings.mjs";
import { profileLanguageHref } from "../lib/profile-language.mjs";
import { reactProps } from "../lib/html-attrs.mjs";
import { directoryQuery, loadTherapistDirectory } from "../lib/therapist-directory.mjs";
import { getTherapists } from "../lib/therapist-upstream.mjs";

export const config = { unstable_runtimeJS: false };

function Layout({ items, page, mobile }) {
  return items.map((item, i) => {
    if (item.content) {
      if (page.template) {
        const Template = Templates[page.template];
        const data = mobile && Array.isArray(page.data.mobileRecommendationIds)
          ? { ...page.data, recommendationIds: page.data.mobileRecommendationIds }
          : page.data;
        return <Template key={i} p={{ ...page.facts, ...data }} />;
      }
      const Main = Content[page.content];
      return <Main key={i} directory={page.directory} directoryQuery={page.directoryQuery} mobile={mobile} />;
    }
    if (item.wrap) return <div key={i} {...reactProps(item.wrap)}><Layout items={item.items} page={page} mobile={mobile} /></div>;
    if (page.directory && ["BodyScriptV23", "BodyScriptV25"].includes(item.chunk)) return null;
    const Chunk = Site[item.chunk];
    return <Chunk key={i} p={page.facts} />;
  });
}

export default function Page({ page, mobile }) {
  return (
    <>
      <NextHead>
        <meta name="viewport" content={page.document.viewport} key="viewport" />
      </NextHead>
      <Layout items={page.layout} page={page} mobile={mobile} />
    </>
  );
}

export async function getServerSideProps({ req, res, resolvedUrl }) {
  const url = new URL(resolvedUrl, "http://local");
  // Next normalizes resolvedUrl by removing trailing slashes, but this one
  // route must distinguish the two forms to avoid redirecting to itself.
  const requestPath = new URL(req.url, "http://local").pathname;
  const routePath = requestPath === "/therapists" || requestPath === "/therapists/" ? requestPath : url.pathname;
  const found = resolve(routePath, url.searchParams);
  if (found.redirect) return { redirect: { destination: found.redirect + url.search, statusCode: 301 } };
  if (!found.key) return { notFound: true };
  const page = prepareProfileRatings(await loadPage(found.key));
  if (found.status === 200 && typeof page.facts.langHref === "string") {
    page.facts.langHref = profileLanguageHref(page.facts.langHref, url.pathname, url.searchParams.get("id"), hasTherapistProfile);
  }
  if (["ContentP1353", "ContentP2144"].includes(page.content)) {
    page.directoryQuery = directoryQuery(url.searchParams, isMobileAgent(req.headers["user-agent"]));
    page.directory = await loadTherapistDirectory({ ...page.directoryQuery, get: getTherapists });
    if (page.directory.ok) {
      const locale = page.content === "ContentP2144" ? "ar" : "en";
      page.directory.data = page.directory.data.map(item => ({ ...item, profileAvailable: hasTherapistProfile(item.id, locale) }));
    }
  }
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
