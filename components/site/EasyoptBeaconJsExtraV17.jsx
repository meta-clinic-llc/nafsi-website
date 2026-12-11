export default function EasyoptBeaconJsExtraV17({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"0e09324294073566927180a85ce8ec8d0e31f3b54fed9e20d3f38a934cb95c09\",\"urlType\":\"page-" + p.postId + "\",\"pageUrl\":\"" + p.path + "\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796220416\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
