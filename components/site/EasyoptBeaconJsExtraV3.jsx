export default function EasyoptBeaconJsExtraV3({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"0fc0bc79dce9e0349dcac218bdd6eb5171db0c94218ff3b14c39275338bbd20e\",\"urlType\":\"post-" + p.postId + "\",\"pageUrl\":\"/ar/----ascs---/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796221832\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
