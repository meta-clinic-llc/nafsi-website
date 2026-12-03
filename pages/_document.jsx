import { Html, Head, Main, NextScript } from "next/document";
import HeadTags from "../components/core/HeadTags.jsx";
import { deviceBodyClass } from "../lib/device.mjs";
import { reactProps } from "../lib/html-attrs.mjs";

export default function Document({ __NEXT_DATA__ }) {
  const { page, mobile } = __NEXT_DATA__.props.pageProps ?? {};
  if (!page) return <Html lang="en"><Head /><body><Main /><NextScript /></body></Html>;
  const { html, body } = page.document;
  return (
    <Html {...reactProps(html)}>
      <Head><HeadTags items={page.head} /></Head>
      <body {...reactProps({ ...body, class: deviceBodyClass(body.class, mobile) })}><Main /><NextScript /></body>
    </Html>
  );
}
