export default function EasyoptBeaconJsExtraV6({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"587fcea0c4addf90df2aceaa57a32ab696a63f45e6d0841fffbc7127c8400ed2\",\"urlType\":\"post-" + p.postId + "\",\"pageUrl\":\"/ar/10-----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796224346\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
