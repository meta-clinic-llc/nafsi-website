import { Html, Head, Main, NextScript } from "next/document";
import HeadTags from "../components/core/HeadTags.jsx";
import { deviceBodyClass } from "../lib/device.mjs";
import { reactProps } from "../lib/html-attrs.mjs";
import { articleBackHitTargetCss } from "../lib/article-back-fix.mjs";
import { mobileHeaderHitTargetCss } from "../lib/mobile-header-fix.mjs";
import { arabicMobileHeaderHitTargetCss } from "../lib/arabic-mobile-header-fix.mjs";

export default function Document({ __NEXT_DATA__ }) {
  const { page, mobile } = __NEXT_DATA__.props.pageProps ?? {};
  if (!page) return <Html lang="en"><Head /><body><Main /><NextScript /></body></Html>;
  const { html, body } = page.document;
  const profile = ["WpPage1437", "WpPage2449"].includes(page.template);
  const home = ["ContentP11", "ContentP1910"].includes(page.content);
  return (
    <Html {...reactProps(html)}>
      <Head>
        <HeadTags items={page.head} />
        <style>{mobileHeaderHitTargetCss}</style>
        {page.locale === "ar" && <style data-nafsi-arabic-header-fix="">{arabicMobileHeaderHitTargetCss}</style>}
        {articleBackHitTargetCss(page.template) && <style>{articleBackHitTargetCss(page.template)}</style>}
        {["3190", "3195"].includes(page.facts?.postId) && <style>{`.elementor-element-d904a1d { width: 100%; aspect-ratio: 1024 / 768; }`}</style>}
        {["885", "2367"].includes(page.facts?.postId) && page.data?.imageWidth === "1024" && page.data?.imageHeight === "804" && <style>{`.elementor-element-d904a1d { width: 100%; aspect-ratio: 1024 / 804; }`}</style>}
        {profile && <style>{`[data-id="64c7b47"]:not([data-nafsi-rating]), [data-id="5a32b51"]:not([data-nafsi-rating]), [data-id="6e63b01"]:not([data-nafsi-rating]), [data-id="0e7f002"]:not([data-nafsi-rating]) { display: none !important; }`}</style>}
        {home && <style>{`.nafsi-therapists-carousel-wrapper .therapist-rating-badge:not([data-nafsi-live-rating]), .nafsi-therapists-carousel-wrapper-ar .therapist-rating-badge:not([data-nafsi-live-rating]) { visibility: hidden !important; }`}</style>}
      </Head>
      <body {...reactProps({ ...body, class: deviceBodyClass(body.class, mobile) })}><Main />{profile && <script src="/nafsi-profile-ratings.js" defer />}{home && <script src="/nafsi-home-ratings.js" defer />}<NextScript /></body>
    </Html>
  );
}
