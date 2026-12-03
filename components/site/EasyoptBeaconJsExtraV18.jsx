export default function EasyoptBeaconJsExtraV18({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"00d05f4ecb2332cb6f3cd43f87964dc086253164a61731c189a70f68013395fa\",\"urlType\":\"author\",\"pageUrl\":\"" + p.path + "\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796298116\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
