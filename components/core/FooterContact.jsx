import contact from "../../content/shared/footer-contact.json";

export default function FooterContact({ locale }) {
  const copy = contact[locale];
  if (!copy) throw new Error(`Unknown footer locale: ${locale}`);
  return (
    <div className={"elementor-element elementor-element-b8db114 elementor-widget elementor-widget-text-editor"} data-id={"b8db114"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
      {copy.lead}
      <a style={{"color":"#cacbcc"}} href={copy.emailHref}>
        {copy.email}
      </a>
      {copy.separator}
      <a style={{"color":"#cacbcc"}} href={copy.phoneHref}>
        {copy.phone}
      </a>
      {" "}
    </div>
  );
}
