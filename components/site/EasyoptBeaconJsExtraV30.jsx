export default function EasyoptBeaconJsExtraV30({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"44c6f9fe7f64a576e4cb694692ed11306314d3a622148b560314953e53b512f5\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"" + p.path + "\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796269634\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
