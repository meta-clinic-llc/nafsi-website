export default function EasyoptBeaconJsExtraV12({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"64e69024275ffa74d93e5e4150408e7ffbbd03ba28ed6a4c5b4444b8812e6fef\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/----ascs---/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796222756\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
