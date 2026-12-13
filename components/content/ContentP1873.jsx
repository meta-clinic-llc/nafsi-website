// /terms-conditions/
import LegalWidget from "../core/LegalWidget.mjs";
import legal from "../../content/site/legal.json";

export default function ContentP1873() {
  return (
    <div id={"content"} className={"site-content"}>
      {" "}
      <div className={"ast-container"}>
        {" "}
        <div id={"primary"} className={"content-area primary"}>
          {" "}
          <main id={"main"} className={"site-main"}>
            {" "}
            <article className={"post-1873 page type-page status-publish ast-article-single"} id={"post-1873"} itemType={"https://schema.org/CreativeWork"} itemScope>
              {" "}
              <header className={"entry-header ast-no-thumbnail ast-no-title ast-header-without-markup"}>
                {" "}
              </header>
              {" "}
              {" "}
              <div className={"entry-content clear"} itemProp={"text"}>
                {" "}
                <div data-elementor-type={"wp-page"} data-elementor-id={"1873"} className={"elementor elementor-1873"} data-elementor-post-type={"page"}>
                  {" "}
                  <div className={"elementor-element elementor-element-566d795 e-flex e-con-boxed e-con e-parent"} data-id={"566d795"} data-element_type={"container"} data-e-type={"container"}>
                    {" "}
                    <div className={"e-con-inner"}>
                      {" "}
                      <LegalWidget widget={legal["ContentP1873"][0]} primary heading={"Terms and conditions"} />
                      {" "}
                      <LegalWidget widget={legal["ContentP1873"][1]} />
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                </div>
                {" "}
              </div>
              {" "}
            </article>
            {" "}
          </main>
          {" "}
        </div>
        {" "}
      </div>
      {" "}
      {" "}
    </div>
  );
}
