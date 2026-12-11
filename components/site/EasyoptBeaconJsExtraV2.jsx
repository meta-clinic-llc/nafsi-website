export default function EasyoptBeaconJsExtraV2({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"cc0252c30ce2a43e1d84497e921e3f0f00ad3eca434caa06fc14b6368ab0030f\",\"urlType\":\"post-" + p.postId + "\",\"pageUrl\":\"/ar/-----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796280185\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
