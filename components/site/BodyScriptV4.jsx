export default function BodyScriptV4({ p }) {
  return (
    <script dangerouslySetInnerHTML={{ __html: "\n    document.addEventListener('click', function (e) {\n\n        const button = e.target.closest('#show-more-focus');\n\n        if (!button) {\n            return;\n        }\n\n        e.preventDefault();\n\n        const section = button.closest('.filter-section');\n\n        if (!section) {\n            return;\n        }\n\n        const options = section.querySelector('.options-group');\n\n        if (!options) {\n            return;\n        }\n\n        const isExpanded = options.classList.toggle('expanded');\n\n        button.textContent = isExpanded\n            ? 'Show less Specializations'\n            : 'Show more Specializations';\n\n    }, true);\n    " }} />
  );
}
