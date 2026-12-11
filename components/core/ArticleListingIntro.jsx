import data from "../../content/shared/article-listing-intro.json";
import approvedPageSeo from "../../content/shared/page-seo.json";

export default function ArticleListingIntro({ locale }) {
  const copy = data[locale];
  if (!copy) throw new Error(`Unsupported article listing locale: ${locale}`);
  const heading = approvedPageSeo[locale === "ar" ? "/ar/المدونات/" : "/articles/"].h1;
  if (locale === "en") return (
    <>
                      <div className={"elementor-element elementor-element-41976f4 elementor-widget elementor-widget-heading"} data-id={"41976f4"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                        {" "}
                        <h1 className={"elementor-heading-title elementor-size-default"}>
                          {heading}
                        </h1>
                        {" "}
                      </div>
                      {" "}
                      <div className={"elementor-element elementor-element-77f1673 elementor-widget elementor-widget-text-editor"} data-id={"77f1673"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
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
                      <div className={"elementor-element elementor-element-41976f4 elementor-widget elementor-widget-heading"} data-id={"41976f4"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                        {" "}
                        <h1 className={"elementor-heading-title elementor-size-default"}>
                          {heading}
                        </h1>
                        {" "}
                      </div>
                      {" "}
                      <div className={"elementor-element elementor-element-77f1673 elementor-widget elementor-widget-text-editor"} data-id={"77f1673"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                        {" "}
                        <div className={"elementor-element elementor-element-2a92094 e-con-full e-flex e-con e-child"} data-id={"2a92094"} data-element_type={"container"} data-e-type={"container"}>
                          <div className={"elementor-element elementor-element-fa43d66 elementor-widget-tablet__width-initial elementor-widget__width-inherit elementor-widget elementor-widget-text-editor animated fadeInUp blur"} data-id={"fa43d66"} data-element_type={"widget"} data-e-type={"widget"} data-settings={"{\"_animation_delay\":90,\"_animation\":\"fadeInUp blur\"}"} data-widget_type={"text-editor.default"}>
                            <div className={"elementor-widget-container"}>
                              <p>
                                {copy.description}
                              </p>
                            </div>
                          </div>
                        </div>
                        {" "}
                      </div>
                      {" "}
    </>
  );
}
