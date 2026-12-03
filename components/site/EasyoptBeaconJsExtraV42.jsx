export default function EasyoptBeaconJsExtraV42({ p }) {
  return (
    <script id={"easyopt-beacon-js-extra"} dangerouslySetInnerHTML={{ __html: "\nvar easyoptBeacon = {\"ajaxUrl\":\"/wp-admin/admin-ajax.php\",\"nonce\":\"" + p.nonce1 + "\",\"token\":\"4ceda12ff86a79185f3b67f1dea9bd737d070247d7b2b1b788ec103a2fd1bdef\",\"urlType\":\"404\",\"pageUrl\":\"" + p.path + "\",\"mobileBreak\":\"768\",\"minLcpSize\":\"10000\",\"rendered\":\"1796306826\",\"need\":{\"lcp\":1,\"classes\":0,\"fonts\":0}};\n//# sourceURL=easyopt-beacon-js-extra\n" }} />
  );
}
