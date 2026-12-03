export default function EasyoptBeaconJsExtraV5({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"18cea4304cbafdcaba64df417e8838c76fb0a7e0386657c047813edfe3ed7a55\",\"urlType\":\"post-" + p.postId + "\",\"pageUrl\":\"/ar/-------/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796248599\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
