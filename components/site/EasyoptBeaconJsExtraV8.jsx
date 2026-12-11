export default function EasyoptBeaconJsExtraV8({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"ed049e231b50cf484aea890ef156f70b649a2d5fdb2344e3cf63e29e3956c085\",\"urlType\":\"news-" + p.postId + "\",\"pageUrl\":\"/ar/news/----/\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796302748\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
