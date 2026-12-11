export default function EasyoptBeaconJsExtraV14({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"bcaaa3f35f3fb5ea38567d0c72471e2249621b2e83b259bff6455d50b71f9b03\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/-------/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796266301\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
