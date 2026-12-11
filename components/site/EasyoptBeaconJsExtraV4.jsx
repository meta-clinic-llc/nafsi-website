export default function EasyoptBeaconJsExtraV4({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"6c8dfec535c0a5a40618e92c6807888ade7496f6c8538fbae603bf49429c8daf\",\"urlType\":\"post-" + p.postId + "\",\"pageUrl\":\"/ar/---desert-barbell-/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796292471\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
