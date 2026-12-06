import headings from "../../content/shared/article-section-headings.json";

const wrappers = {
  recommended: { id: "015db65", className: "elementor-element elementor-element-015db65 elementor-widget elementor-widget-heading" },
  more: { id: "eff5b05", className: "elementor-element elementor-element-eff5b05 headi elementor-widget elementor-widget-heading" },
};

export default function ArticleSectionHeading({ locale, field }) {
  const wrapper = wrappers[field];
  const text = headings[locale]?.[field];
  if (!wrapper || typeof text !== "string") throw new Error("Unsupported article section heading");
  return (
    <div className={wrapper.className} data-id={wrapper.id} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
      {" "}
      <h2 className={"elementor-heading-title elementor-size-default"}>{text}</h2>
      {" "}
    </div>
  );
}
