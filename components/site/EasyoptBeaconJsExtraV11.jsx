export default function EasyoptBeaconJsExtraV11({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"9a039e08e661f5bfafdeefae7604f02fb216842bdb1eff5ca668bae8751d0d17\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/--desert-barbell----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796304794\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
