export default function EasyoptBeaconJsExtraV15({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"cd999ad0d5728c5fae6ff7f52a2a6c040eca6a423fea410c619f11338aef4751\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/--nafsi-----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796304804\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
