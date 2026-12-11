export default function BodyScript({ p }) {
  return (
    <script dangerouslySetInnerHTML={{ __html: "\n\t\t\t(function(){if(window.matchMedia('(max-width:921.99px)').matches){document.body.classList.add('ast-header-break-point');document.body.classList.remove('ast-desktop');}})();\n\t\t\t" }} />
  );
}
