import data from "../../content/shared/news-spotlight.json";

export default function NewsSpotlightIntro({ locale }) {
  const copy = data[locale];
  if (!copy) throw new Error(`Unsupported news locale: ${locale}`);
  if (locale === "en") return (
    <>
                  <div className={"elementor-element elementor-element-83a0745 elementor-widget elementor-widget-heading"} data-id={"83a0745"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                    {" "}
                    <h2 className={"elementor-heading-title elementor-size-default"}>
                      {copy.heading}
                    </h2>
                    {" "}
                  </div>
                  {" "}
                  <div className={"elementor-element elementor-element-2f4c2a0 elementor-widget elementor-widget-text-editor"} data-id={"2f4c2a0"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                    {" "}
                    <p>
                      {copy.description}
                    </p>
                    {" "}
                  </div>
                  {" "}
    </>
  );
  return (
    <>
                  <div className={"elementor-element elementor-element-f59b708 elementor-widget elementor-widget-heading"} data-id={"f59b708"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                    {" "}
                    <h2 className={"elementor-heading-title elementor-size-default"}>
                      {copy.heading}
                    </h2>
                    {" "}
                  </div>
                  {" "}
                  <div className={"elementor-element elementor-element-76c3efa elementor-widget elementor-widget-text-editor"} data-id={"76c3efa"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                    {" "}
                    <p>
                      {copy.description}
                    </p>
                    {" "}
                  </div>
                  {" "}
    </>
  );
}
