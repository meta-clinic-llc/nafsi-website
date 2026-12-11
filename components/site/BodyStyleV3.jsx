export default function BodyStyleV3({ p }) {
  return (
    <style dangerouslySetInnerHTML={{ __html: "\n        /* إعطاء الأيقونة مساحة لمس كافية ومنع حجبها */\n        .elementor-popup-modal .dialog-close-button {\n            pointer-events: auto !important;\n            cursor: pointer !important;\n            z-index: 999999 !important;\n        }\n        .elementor-popup-modal .dialog-close-button svg {\n            pointer-events: none !important; /* لضمان وصول الضغط للزر الحاضن */\n        }\n    " }} />
  );
}
