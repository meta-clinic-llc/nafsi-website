export default function EasyoptBeaconJsExtraV26({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"55b1ee60dad4aa709d3fcd626cc5cbc8365605ab69a9e492710e0c273d9e23f6\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"" + p.path + "\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796304832\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
