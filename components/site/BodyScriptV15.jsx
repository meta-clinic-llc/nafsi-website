export default function BodyScriptV15({ p }) {
  return (
    <script dangerouslySetInnerHTML={{ __html: "if(!window.__eoNoojs){window.__eoNoojs=1;var eopfn=function(){var b=document.body;if(b){b.classList.remove(\"noojs\")}};document.addEventListener(\"DOMContentLoaded\",function(){eopfn()})}" }} />
  );
}
