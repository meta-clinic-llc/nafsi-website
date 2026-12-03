export default function WpI18nJsAfter({ p }) {
  return (
    <script id={"wp-i18n-js-after"} dangerouslySetInnerHTML={{ __html: "\nwp.i18n.setLocaleData( { 'text direction\\u0004ltr': [ 'ltr' ] } );\n//# sourceURL=wp-i18n-js-after\n" }} />
  );
}
