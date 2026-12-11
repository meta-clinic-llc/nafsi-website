import intro from "../../content/shared/footer-intro.json";

export default function FooterIntro({ locale }) {
  const copy = intro[locale];
  return (
    <>
      <div className={"elementor-element elementor-element-b337588 elementor-hidden-mobile elementor-widget elementor-widget-heading"} data-id={"b337588"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
        {" "}
        <h2 className={"elementor-heading-title elementor-size-default"}>
          {copy.desktopFirst}
          <br />
          {copy.desktopLast}
        </h2>
        {" "}
      </div>
      {" "}
      <div className={"elementor-element elementor-element-c43b70e elementor-hidden-desktop elementor-hidden-tablet elementor-widget elementor-widget-heading"} data-id={"c43b70e"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
        {" "}
        <h2 className={"elementor-heading-title elementor-size-default"}>
          {copy.mobileFirst}
          {copy.mobileLast !== null && <><br />{copy.mobileLast}</>}
        </h2>
        {" "}
      </div>
      {" "}
      <div className={"elementor-element elementor-element-4f8605a elementor-widget elementor-widget-text-editor"} data-id={"4f8605a"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
        {" "}
        <p>{copy.newsletter}</p>
        {" "}
      </div>
      {" "}
    </>
  );
}
