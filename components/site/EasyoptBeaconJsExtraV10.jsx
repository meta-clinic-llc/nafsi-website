export default function EasyoptBeaconJsExtraV10({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"6c46d72b5901aab6be185bed220718800166a0b6682532878bc6f829c0d9eea7\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/-----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796304790\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
