import DirectoryFilterChips from "../therapists/DirectoryFilterChips.mjs";
import TherapistDirectory from "../therapists/TherapistDirectory.mjs";
// /therapists/
export default function ContentP1353({ directory, directoryQuery }) {
  return (
    <div id={"content"} className={"site-content"}>
      <script src="/nafsi-directory-filters.js" defer />
      {" "}
      <div className={"ast-container"}>
        {" "}
        <div id={"primary"} className={"content-area primary"}>
          {" "}
          <main id={"main"} className={"site-main"}>
            {" "}
            <article className={"post-1353 page type-page status-publish ast-article-single"} id={"post-1353"} itemType={"https://schema.org/CreativeWork"} itemScope>
              {" "}
              <header className={"entry-header ast-no-thumbnail ast-no-title ast-header-without-markup"}>
                {" "}
              </header>
              {" "}
              {" "}
              <div className={"entry-content clear"} itemProp={"text"}>
                {" "}
                <div data-elementor-type={"wp-page"} data-elementor-id={"1353"} className={"elementor elementor-1353"} data-elementor-post-type={"page"}>
                  {" "}
                  <div className={"elementor-element elementor-element-079a47e e-flex e-con-boxed e-con e-parent"} data-id={"079a47e"} data-element_type={"container"} data-e-type={"container"}>
                    {" "}
                    <div className={"e-con-inner"}>
                      {" "}
                      <div className={"elementor-element elementor-element-2fdece2 e-con-full e-flex e-con e-child"} data-id={"2fdece2"} data-element_type={"container"} data-e-type={"container"}>
                        {" "}
                        <div className={"elementor-element elementor-element-751e6b1 e-con-full e-flex e-con e-child"} data-id={"751e6b1"} data-element_type={"container"} data-e-type={"container"}>
                          {" "}
                          <div className={"elementor-element elementor-element-cb9fbf3 elementor-widget elementor-widget-heading"} data-id={"cb9fbf3"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                            {" "}
                            <h2 className={"elementor-heading-title elementor-size-default"}>
                              {"Professionals you can count on"}
                            </h2>
                            {" "}
                          </div>
                          {" "}
                          <div className={"elementor-element elementor-element-e7df24f elementor-hidden-desktop elementor-hidden-tablet elementor-widget elementor-widget-text-editor"} data-id={"e7df24f"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                            {" "}
                            <p>
                              {"A hand-picked team of mental health therapists, professionals and doctors who are dedicated to helping you overcome your mental health challenges and develop effective coping mechanisms, ultimately leading to a healthier and happier life."}
                            </p>
                            {" "}
                          </div>
                          {" "}
                        </div>
                        {" "}
                        <div className={"elementor-element elementor-element-4b912bf e-con-full e-flex e-con e-child"} data-id={"4b912bf"} data-element_type={"container"} data-e-type={"container"}>
                          {" "}
                          <div className={"elementor-element elementor-element-880f684 elementor-widget elementor-widget-html"} data-id={"880f684"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"html.default"}>
                            {" "}
                            <form className={"search-container"} action={"/therapists/"} method={"get"} >
                              <input type="search" name="q" aria-label="Search therapists" placeholder="Search therapists" defaultValue={directoryQuery?.q || ""} />
                              {Object.entries(directoryQuery?.filters || {}).flatMap(([key, values]) => values.map(value => <input key={key + value} type="hidden" name={key} value={value} />))}
                              <button type="submit" aria-label="Search" style={{background:"transparent",border:0,padding:0,cursor:"pointer"}}><img alt="" src="/wp-content/uploads/2026/08/Frame-1984077401-1.svg" /></button>
                            </form>
                            {" "}
                          </div>
                          {" "}
                          <div className={"elementor-element elementor-element-080ae88 elementor-widget elementor-widget-button"} data-id={"080ae88"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"button.default"}>
                            {" "}
                            <a className={"elementor-button elementor-button-link elementor-size-sm"} href={"#elementor-action%3Aaction%3Dpopup%3Aopen%26settings%3DeyJpZCI6IjEzODMiLCJ0b2dnbGUiOmZhbHNlfQ%3D%3D"}>
                              {" "}
                              <span className={"elementor-button-content-wrapper"}>
                                {" "}
                                <span className={"elementor-button-icon"}>
                                  {" "}
                                  <svg xmlns={"http://www.w3.org/2000/svg"} width={"23"} height={"19"} viewBox={"0 0 23 19"} fill={"none"}>
                                    <path d={"M4.68519 9.35356C6.82911 9.35356 8.63222 10.8379 9.18902 12.8614H21.7222C22.4277 12.8614 22.9997 13.4506 23 14.1768C23 14.9033 22.4279 15.4922 21.7222 15.4922H9.18902C8.63256 17.5162 6.82948 19 4.68519 19C2.09763 19 0 16.8406 0 14.1768C0.000299406 11.5132 2.09781 9.35356 4.68519 9.35356ZM20.4444 4.82322C20.4444 3.61241 19.491 2.63085 18.3148 2.63085C17.1387 2.63085 16.1852 3.61241 16.1852 4.82322C16.1852 6.03404 17.1387 7.0156 18.3148 7.0156C19.491 7.0156 20.4444 6.03404 20.4444 4.82322ZM2.55556 14.1768C2.55556 15.3876 3.50902 16.3692 4.68519 16.3692C5.86135 16.3692 6.81482 15.3876 6.81482 14.1768C6.81452 12.9662 5.86116 11.9844 4.68519 11.9844C3.50921 11.9844 2.55586 12.9662 2.55556 14.1768ZM23 4.82322C23 7.48701 20.9024 9.64644 18.3148 9.64644C16.1707 9.64644 14.3676 8.1624 13.811 6.13865H1.27778C0.572081 6.13865 8.21335e-09 5.54971 0 4.82322C1.01549e-07 4.09673 0.572081 3.5078 1.27778 3.5078H13.811C14.3676 1.48405 16.1707 0 18.3148 0C20.9024 0 23 2.15943 23 4.82322Z"} fill={"#717476"} />
                                  </svg>
                                  {" "}
                                </span>
                                {" "}
                                <span className={"elementor-button-text"}>
                                  {"Filters"}
                                </span>
                                {" "}
                              </span>
                              {" "}
                            </a>
                            {" "}
                          </div>
                          {" "}
                        </div>
                        {" "}
                      </div>
                      {" "}
                      <div className={"elementor-element elementor-element-d1569c1 e-con-full e-flex e-con e-child"} data-id={"d1569c1"} data-element_type={"container"} data-e-type={"container"}>
                        {" "}
                        <div className={"elementor-element elementor-element-6c66a32 elementor-hidden-mobile elementor-widget elementor-widget-text-editor"} data-id={"6c66a32"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                          {" "}
                          <p>
                            {"A hand-picked team of mental health therapists, professionals and doctors who are dedicated to helping you overcome your mental health challenges and develop effective coping mechanisms, ultimately leading to a healthier and happier life."}
                          </p>
                          {" "}
                        </div>
                        {" "}
                        <div className={"elementor-element elementor-element-3df85d9 elementor-widget elementor-widget-html"} data-id={"3df85d9"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"html.default"}>
                          {" "}
                          <div id={"selected-filters-container"} style={{"display":Object.keys(directoryQuery?.filters || {}).length ? "flex" : "none","alignItems":"center","gap":"10px","flexWrap":"wrap","marginBottom":"20px"}}>
                            {" "}
                            <div id={"active-chips"} style={{"display":"flex","gap":"8px","flexWrap":"wrap"}}>
                              <DirectoryFilterChips filters={directoryQuery?.filters} locale="en" />
                            </div>
                            {" "}
                            <button id={"clear-all-chips"} style={{"background":"none","border":"none","color":"#A6A8A9","cursor":"pointer","fontSize":"12px","boxShadow":"none"}}>
                              {" Reset all filters \n"}
                              <span style={{"fontSize":"18px"}}>
                                {"×"}
                              </span>
                              {" "}
                            </button>
                            {" "}
                          </div>
                          {" "}
                        </div>
                        {" "}
                      </div>
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                  <div className={"elementor-element elementor-element-8c6cedc e-flex e-con-boxed e-con e-parent"} data-id={"8c6cedc"} data-element_type={"container"} data-e-type={"container"}>
                    {" "}
                    <div className={"e-con-inner"}>
                      {" "}
                      <div className={"elementor-element elementor-element-6991016 elementor-widget elementor-widget-shortcode"} data-id={"6991016"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"shortcode.default"}>
                        {" "}
                        <div className={"elementor-shortcode"}>
                          {" "}
                          <style dangerouslySetInnerHTML={{ __html: "\n\n@import url('/vendor/93b32d159716608a291c.css');\n\n\n\n.nafsi-therapists-results-wrapper,\n.nafsi-therapists-results-wrapper *,\n.nafsi-therapists-results-wrapper *::before,\n.nafsi-therapists-results-wrapper *::after {\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n\n\n.nafsi-therapists-results-wrapper {\n    width: 100%;\n    position: relative;\n    overflow: hidden;\n    padding: 40px 0;\n\n}\n\n\n\n.nafsi-therapists-results-wrapper .therapists-grid {\n    width: 100%;\n    margin: 0 auto;\n    display: grid;\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n    gap: 30px;\n    padding: 10px 0;\n    box-sizing: border-box;\n}\n\n\n\n\n.nafsi-therapists-results-wrapper .therapist-card-link {\n    text-decoration: none !important;\n    color: inherit !important;\n    display: block;\n    width: 100%;\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n\n\n.nafsi-therapists-results-wrapper .therapist-card {\n    position: relative;\n    background: #ffffff;\n    border-radius: 28px;\n\n    padding: 0 0 0 24px;\n    display: flex !important;\n    flex-direction: column !important;\n    justify-content: space-between !important;\n    height: 284px !important;\n\n    box-sizing: border-box;\n\n    overflow: hidden !important;\n\n    isolation: isolate;\n\n    box-shadow: 0 10px 30px rgba(0,0,0,0.04);\n\n    transform: translateZ(0);\n\n    will-change: transform;\n\n    transition:\n        transform 0.3s ease,\n        box-shadow 0.3s ease;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n\n.nafsi-therapists-results-wrapper .therapist-content-wrapper {\n    display: flex;\n\n    flex-direction: row;\n\n    justify-content: space-between;\n\n    align-items: center;\n\n    height: 100%;\n\n    width: 100%;\n\n    position: relative;\n\n    z-index: 1;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n\n.nafsi-therapists-results-wrapper .therapist-info {\n    flex: 1;\n\n    display: flex;\n\n    flex-direction: column;\n\n    justify-content: center;\n\n    align-items: flex-start;\n\n    padding-top: 20px;\n\n    box-sizing: border-box;\n\n    z-index: 2;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n\n\n.nafsi-therapists-results-wrapper .therapist-rating-badge {\n  position: absolute;\n    top: 30px;\n    left: 24px;\n    background: #FFF7CA;\n    color: #4D5154;\n    font-size: 12.73px;\n    font-weight: 400;\n    padding: 4px 8px;\n    border-radius: 706.62px;\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    z-index: 5;\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapist-rating-badge span {\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .rating-icon {\n    width: 14px;\n\n    height: 14px;\n\n    object-fit: contain;\n}\n\n\n\n\n.nafsi-therapists-results-wrapper .therapist-name {\n    font-size: 26px !important;\n    font-weight: 400 !important;\n    color: #222222 !important;\n    margin: 0 0 4px 0 !important;\n    line-height: 1.25 !important;\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapist-title {\n   \n                font-size: 15px !important;\n\n                color: #717476;\n\n                margin:\n                    0\n                    0\n                    14px\n                    0 !important;\n\n                font-weight: 400;\n\n                line-height: 1.4;\n\t\t\t\tfont-family: 'Readex Pro', sans-serif !important;\n}\n\n/* \n.nafsi-therapists-results-wrapper .therapist-meta {\n    display: flex;\n\n    flex-direction: row;\n\n    gap: 10px;\n\n    align-items: center;\n\n    flex-wrap: wrap;\n\n    margin-top: -2px;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .meta-item {\n    display: flex;\n\n    align-items: center;\n\n    gap: 5px;\n\n    font-size: 13px !important;\n\n    color: #717476 !important;\n\n    font-weight: 300 !important;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .meta-item span {\n    font-weight: 400 !important;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .meta-item img {\n    width: 12px;\n\n    height: 12px;\n\n    object-fit: contain;\n}\n */\n\n.nafsi-therapists-results-wrapper .therapist-meta {\n    display: flex !important;\n    flex-direction: row !important;\n    align-items: center !important;\n    gap: 10px !important;\n    flex-wrap: wrap !important;\n    width: 100% !important;\n    position: relative !important;\n    z-index: 10 !important;\n}\n\n.nafsi-therapists-results-wrapper .meta-item {\n    display: inline-flex !important;\n    flex-direction: row !important;\n    align-items: center !important;\n    justify-content: flex-start !important;\n    gap: 5px !important;\n    flex: 0 0 auto !important;\n    width: auto !important;\n    min-width: 0 !important;\n    white-space: nowrap !important;\n    position: relative !important;\n    z-index: 10 !important;\n}\n.nafsi-therapists-results-wrapper .meta-item span {\n    font-weight: 400 !important;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n.nafsi-therapists-results-wrapper .meta-item img {\n    display: block !important;\n    visibility: visible !important;\n    opacity: 1 !important;\n    width: 12px !important;\n    height: 12px !important;\n    min-width: 12px !important;\n    min-height: 12px !important;\n    max-width: 12px !important;\n    max-height: 12px !important;\n    object-fit: contain !important;\n    flex: 0 0 12px !important;\n    position: relative !important;\n    z-index: 11 !important;\n}\n\n.nafsi-therapists-results-wrapper .therapist-image {\n    width: 55%;\n\n    height: 100%;\n\n    position: relative;\n\n    display: flex;\n\n    align-items: flex-end;\n\n    justify-content: center;\n\n    overflow: hidden !important;\n\n    border-radius: 0 28px 28px 0;\n\n    z-index: 1;\n\n    margin-right: 17px !important;\n}\n\n\n\n.nafsi-therapists-results-wrapper .therapist-image img {\n    width: calc(100% - 0px);\n\n    height: calc(100% - 0px);\n\n    max-width: none !important;\n\n    object-fit: cover;\n\n    object-position: top center;\n\n    display: block;\n\n    transform: translate(10px, -10px);\n\n    z-index: 1;\n}\n\n/* =========================================\n   THERAPIST IMAGE GRADIENT\n   ========================================= */\n\n.nafsi-therapists-results-wrapper .therapist-image {\n    position: relative !important;\n    overflow: hidden !important;\n}\n\n/* Gradient is attached directly to the image container */\n.nafsi-therapists-results-wrapper .therapist-image::after {\n    content: \"\";\n    position: absolute;\n    bottom: 0;\n    left: 0;\n    right: 0;\n\n    width: 100%;\n       height: 80%;\nbackground: linear-gradient(\n  180deg,\n  rgba(255, 255, 255, 0) 0%,\n  rgba(255, 255, 255, 0.42) 20%,\n  rgba(255, 255, 255, 0.60) 40%,\n  rgba(255, 255, 255, 0.85) 60%,\n  rgba(255, 255, 255, 0.99) 80%,\n  #FFFFFF 100%\n);\n\n    pointer-events: none;\n    z-index: 3;\n}\n\t\n.nafsi-therapists-results-wrapper .therapist-card-btn {\n    position: absolute;\n\n    bottom: -60px;\n\n    left: 20px;\n\n    right: 20px;\n\n    width: calc(100% - 40px);\n\n    background: #222222;\n\n    color: #ffffff;\n\n    text-align: center;\n\n    padding: 8px 24px;\n\n    border-radius: 16px;\n\n    font-size: 16px !important;\n\n    font-weight: 400 !important;\n\n    z-index: 10;\n\n    opacity: 0;\n\n    transition:\n        all 0.35s cubic-bezier(\n            0.25,\n            1,\n            0.5,\n            1\n        );\n\n    transform: translateZ(0);\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapist-card-btn span {\n    font-family: 'Readex Pro', sans-serif !important;\n\n    font-weight: 400 !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapist-card:hover .therapist-card-btn {\n    bottom: 16px;\n\n    opacity: 1;\n}\n\n\n.nafsi-therapists-results-wrapper .therapist-card-btn:hover {\n    background-color: #25A6AA;\n}\n\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination {\n    display: flex;\n\n    justify-content: center;\n\n    align-items: center;\n\n    gap: 8px;\n\n    margin-top: 45px;\n\n    direction: ltr;\n\n    width: 100%;\n\n    flex-wrap: wrap;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination a,\n.nafsi-therapists-results-wrapper .therapists-pagination span {\n    display: flex;\n\n    align-items: center;\n\n    justify-content: center;\n\n    min-width: 40px;\n\n    min-height: 40px;\n\n    padding: 14px 24px;\n\n    border-radius: 10px;\n\n    text-decoration: none !important;\n\n    font-size: 14px;\n\n    line-height: 1;\n\n    font-weight: 500;\n\n    box-sizing: border-box;\n\n    transition: all 0.25s ease;\n\n    font-family: 'Readex Pro', sans-serif !important;\n}\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination a {\n    background: linear-gradient(\n        277.53deg,\n        #36CED3 -42.43%,\n        #B5EFD6 152.27%\n    );\n\n    color: #ffffff;\n}\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination .current {\n    background: #25A6AA1F;\n\n    border: 1px solid #36CED3;\n\n    color: #36CED3;\n}\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination a:hover {\n    transform: translateY(-2px);\n\n    opacity: 0.9;\n}\n\n\n.nafsi-therapists-results-wrapper .therapists-pagination .prev-next {\n    min-width: auto;\n\n    white-space: nowrap;\n}\n\n\n\n@media (max-width: 991px) {\n\n    .nafsi-therapists-results-wrapper .therapists-grid {\n        grid-template-columns: repeat(2, minmax(0, 1fr));\n\n        gap: 24px;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapist-card {\n        height: 284px !important;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapist-name {\n        font-size: 23px !important;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapist-title {\n        font-size: 14px !important;\n    }\n\n}\n\n\n\n\n@media (max-width: 575px) {\n\n\n    .nafsi-therapists-results-wrapper {\n        width: 100% !important;\n        padding: 40px 16px;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapists-grid {\n        width: 100%;\n        grid-template-columns: 1fr;\n        gap: 20px;\n        padding: 10px 0;\n    }\n\n\n\n    .nafsi-therapists-results-wrapper .therapist-card {\n        width: 100% !important;\n\n        height: 230px !important;\n\n        margin: 0 auto !important;\n\n        overflow: hidden !important;\n    }\n\n\n\n    .nafsi-therapists-results-wrapper .therapist-content-wrapper {\n        width: 100%;\n\n        height: 100%;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapist-rating-badge {\n        font-size: 12px !important;\n\n        padding: 6.43px !important;\n    }\n\n\n    .nafsi-therapists-results-wrapper .rating-icon {\n        width: 11px;\n\n        height: 11px;\n    }\n\n\n\n    .nafsi-therapists-results-wrapper .therapist-info {\n        padding-top: 20px;\n    }\n\n\n\n\n    .nafsi-therapists-results-wrapper .therapist-name {\n        font-size: 18px !important;\n\n        margin: 0 0 4px 0 !important;\n\n        line-height: 1.25 !important;\n\n        max-width: 100%;\n\n        white-space: normal;\n\n        overflow-wrap: break-word;\n    }\n\n\n    /* TITLE */\n\n    .nafsi-therapists-results-wrapper .therapist-title {\n       font-size: 11px !important; white-space: normal !important; overflow: visible !important; text-overflow: unset !important; width: 100% !important; max-width: 100% !important; display: block !important; line-height: 1.4 !important; overflow-wrap: break-word !important; word-break: normal !important;\n    }\n\n\n    /* META */\n\n    .nafsi-therapists-results-wrapper .therapist-meta {\n        gap: 10px;\n\n        margin-top: -10px;\n    }\n\n\n    .nafsi-therapists-results-wrapper .meta-item {\n        font-size: 10px !important;\n    }\n\n\n    .meta-item img {\n        width: 10px !important;\n        height: 10px !important;\n    }\n\n    /* OVERLAY */\n\n    .nafsi-therapists-results-wrapper .therapist-image-overlay {\n        height: 50%;\n    }\n\n\n    /* BUTTON */\n\n    .nafsi-therapists-results-wrapper .therapist-card-btn {\n        left: 20px;\n\n        right: 20px;\n\n        width: calc(100% - 40px);\n\n        font-size: 14px !important;\n\n        padding: 8px 20px;\n    }\n\n\n    /* PAGINATION */\n\n    .nafsi-therapists-results-wrapper .therapists-pagination {\n        margin-top: 30px;\n\n        gap: 5px;\n\n        flex-wrap: wrap;\n    }\n\n\n    .nafsi-therapists-results-wrapper .therapists-pagination a,\n    .nafsi-therapists-results-wrapper .therapists-pagination span {\n        min-width: 34px;\n\n        min-height: 34px;\n\n        padding: 8px 12px;\n\n        font-size: 12px;\n    }\n\n}\n\n" }} />
                          {" "}
                          <div id={"therapists-results"} className={"nafsi-therapists-results-wrapper"} data-directory-status={directory?.ok ? "ok" : "error"}>
                            <TherapistDirectory result={directory} locale="en" query={directoryQuery} />
                          </div>
                          {" "}
                        </div>
                        {" "}
                      </div>
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                  <div className={"elementor-element elementor-element-5b164e4 e-flex e-con-boxed e-con e-parent"} data-id={"5b164e4"} data-element_type={"container"} data-e-type={"container"}>
                    {" "}
                    <div className={"e-con-inner"}>
                      {" "}
                      <div className={"elementor-element elementor-element-68a050f e-con-full e-flex e-con e-child"} data-id={"68a050f"} data-element_type={"container"} data-e-type={"container"}>
                        {" "}
                        <div className={"elementor-element elementor-element-9683722 e-con-full e-flex e-con e-child"} data-id={"9683722"} data-element_type={"container"} data-e-type={"container"}>
                          {" "}
                          <div className={"elementor-element elementor-element-a8eb83d e-con-full e-flex e-con e-child"} data-id={"a8eb83d"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"sticky\":\"top\",\"sticky_offset\":90,\"sticky_parent\":\"yes\",\"sticky_on\":[\"desktop\",\"tablet\",\"mobile\"],\"sticky_effects_offset\":0,\"sticky_anchor_link_offset\":0}"}>
                            {" "}
                            <div className={"elementor-element elementor-element-1e29193 elementor-hidden-mobile elementor-widget elementor-widget-heading"} data-id={"1e29193"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                              {" "}
                              <h2 className={"elementor-heading-title elementor-size-default"}>
                                {"Everything you need to know"}
                              </h2>
                              {" "}
                            </div>
                            {" "}
                            <div className={"elementor-element elementor-element-4921284 e-con-full e-flex e-con e-child"} data-id={"4921284"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
                              {" "}
                              <div className={"elementor-element elementor-element-49051bd elementor-widget elementor-widget-heading"} data-id={"49051bd"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                                {" "}
                                <h2 className={"elementor-heading-title elementor-size-default"}>
                                  {"Still Have Questions ?"}
                                </h2>
                                {" "}
                              </div>
                              {" "}
                              <div className={"elementor-element elementor-element-b252beb elementor-widget elementor-widget-text-editor"} data-id={"b252beb"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                {"\n\t\t\t\t\t\t\t\t\tFeel free to chat with our friendly team anytime —we’re here to help!\t\t\t\t\t\t\t\t"}
                              </div>
                              {" "}
                              <div className={"elementor-element elementor-element-5384212 e-con-full e-flex e-con e-child"} data-id={"5384212"} data-element_type={"container"} data-e-type={"container"}>
                                {" "}
                                <a className={"elementor-element elementor-element-fb91816 e-con-full buttons elementor-hidden-mobile e-flex e-con e-child"} data-id={"fb91816"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"} href={"/#download"}>
                                  {" "}
                                  <div className={"elementor-element elementor-element-0a8325d headi elementor-widget elementor-widget-heading"} data-id={"0a8325d"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                                    {" "}
                                    <h2 className={"elementor-heading-title elementor-size-default"}>
                                      {"Book Now"}
                                    </h2>
                                    {" "}
                                  </div>
                                  {" "}
                                  <div className={"elementor-element elementor-element-54a67d9 e-con-full box-svg e-flex e-con e-child"} data-id={"54a67d9"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-f4de6b8 svg-btn  elementor-view-default elementor-widget elementor-widget-icon"} data-id={"f4de6b8"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"icon.default"}>
                                      {" "}
                                      <div className={"elementor-icon-wrapper"}>
                                        {" "}
                                        <div className={"elementor-icon"}>
                                          {" "}
                                          <svg xmlns={"http://www.w3.org/2000/svg"} width={"14"} height={"14"} viewBox={"0 0 14 14"} fill={"none"}>
                                            <path d={"M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z"} fill={"#222222"} />
                                          </svg>
                                          {" "}
                                        </div>
                                        {" "}
                                      </div>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </a>
                                {" "}
                                <a className={"elementor-element elementor-element-3113721 e-con-full buttons elementor-hidden-desktop elementor-hidden-tablet e-flex e-con e-child"} data-id={"3113721"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"} href={"https://onelink.to/z798kn"}>
                                  {" "}
                                  <div className={"elementor-element elementor-element-87d9092 headi elementor-widget elementor-widget-heading"} data-id={"87d9092"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                                    {" "}
                                    <h2 className={"elementor-heading-title elementor-size-default"}>
                                      {"Book Now"}
                                    </h2>
                                    {" "}
                                  </div>
                                  {" "}
                                  <div className={"elementor-element elementor-element-49e122b e-con-full box-svg e-flex e-con e-child"} data-id={"49e122b"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-38a1750 svg-btn  elementor-view-default elementor-widget elementor-widget-icon"} data-id={"38a1750"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"icon.default"}>
                                      {" "}
                                      <div className={"elementor-icon-wrapper"}>
                                        {" "}
                                        <div className={"elementor-icon"}>
                                          {" "}
                                          <svg xmlns={"http://www.w3.org/2000/svg"} width={"14"} height={"14"} viewBox={"0 0 14 14"} fill={"none"}>
                                            <path d={"M7.47934 13.8016C7.21483 14.0662 6.78599 14.0661 6.52143 13.8016C6.25688 13.5371 6.25688 13.1083 6.52143 12.8437L11.6874 7.67773L0.677413 7.67772C0.303463 7.67761 0.000118835 7.37426 -1.29542e-06 7.0003C-1.26271e-06 6.62625 0.303388 6.323 0.677413 6.32288L11.6874 6.32288L6.52143 1.15622C6.25689 0.89167 6.25689 0.462852 6.52143 0.198303C6.786 -0.0660273 7.21486 -0.0661741 7.47934 0.198303L13.8016 6.52135C14.0661 6.7859 14.0662 7.21475 13.8016 7.47926L7.47934 13.8016Z"} fill={"#222222"} />
                                          </svg>
                                          {" "}
                                        </div>
                                        {" "}
                                      </div>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </a>
                                {" "}
                              </div>
                              {" "}
                            </div>
                            {" "}
                          </div>
                          {" "}
                        </div>
                        {" "}
                        <div className={"elementor-element elementor-element-e70ae66 e-con-full e-flex e-con e-child"} data-id={"e70ae66"} data-element_type={"container"} data-e-type={"container"}>
                          {" "}
                          <div className={"elementor-element elementor-element-3cb7ff3 elementor-hidden-desktop elementor-hidden-tablet elementor-widget elementor-widget-heading"} data-id={"3cb7ff3"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                            {" "}
                            <h2 className={"elementor-heading-title elementor-size-default"}>
                              {"Everything you need to know"}
                            </h2>
                            {" "}
                          </div>
                          {" "}
                          <div className={"elementor-element elementor-element-4b19217 elementor-widget elementor-widget-n-accordion"} data-id={"4b19217"} data-element_type={"widget"} data-e-type={"widget"} data-settings={"{\"default_state\":\"expanded\",\"max_items_expended\":\"one\",\"n_accordion_animation_duration\":{\"unit\":\"ms\",\"size\":400,\"sizes\":[]}}"} data-widget_type={"nested-accordion.default"}>
                            {" "}
                            <div className={"e-n-accordion"} aria-label={"Accordion. Open links with Enter or Space, close with Escape, and navigate with Arrow Keys"}>
                              {" "}
                              <details id={"e-n-accordion-item-7870"} className={"e-n-accordion-item"} open>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"1"} tabIndex={"0"} aria-expanded={"true"} aria-controls={"e-n-accordion-item-7870"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {" How does Nafsi work? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7870"} className={"elementor-element elementor-element-8a0a3d4 e-con-full e-flex e-con e-child"} data-id={"8a0a3d4"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7870"} className={"elementor-element elementor-element-99deb80 e-con-full e-flex e-con e-child"} data-id={"99deb80"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-3492b8b elementor-widget elementor-widget-text-editor"} data-id={"3492b8b"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"We make it easy for you to find the right help for you. We will start by asking you some questions to identify your needs, preferences, and the issues you are dealing with; Alternatively, you can browse our professionals’ profiles and select the therapist you believe is right for you. Once you match with a therapist, you can schedule a video session at any available slots convenient for you."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                              <details id={"e-n-accordion-item-7871"} className={"e-n-accordion-item"}>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"2"} tabIndex={"-1"} aria-expanded={"false"} aria-controls={"e-n-accordion-item-7871"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {" How will I communicate with my therapist? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7871"} className={"elementor-element elementor-element-a5d28c8 e-con-full e-flex e-con e-child"} data-id={"a5d28c8"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7871"} className={"elementor-element elementor-element-ce832e4 e-con-full e-flex e-con e-child"} data-id={"ce832e4"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-3d0dd7b elementor-widget elementor-widget-text-editor"} data-id={"3d0dd7b"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"You will have a video session with your therapist through a private & confidential tele-consultation platform – that is certified by the regulators. You can remain in touch with your therapist via email or chat between your sessions."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                              <details id={"e-n-accordion-item-7872"} className={"e-n-accordion-item"}>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"3"} tabIndex={"-1"} aria-expanded={"false"} aria-controls={"e-n-accordion-item-7872"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {" Why choose Nafsi? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7872"} className={"elementor-element elementor-element-c507209 e-con-full e-flex e-con e-child"} data-id={"c507209"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7872"} className={"elementor-element elementor-element-9ade5a8 e-con-full e-flex e-con e-child"} data-id={"9ade5a8"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-853cd44 elementor-widget elementor-widget-text-editor"} data-id={"853cd44"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"Our passionate and compassionate professionals are driven by the mission of helping people live better and happier lives every day. Nafsi’s values are empathy, inclusivity, confidentiality & community. The professionals we onboard are trained & vetted to adopt these values when they deliver high quality care on Nafsi. And we take the burden off you to find the right match for your mental health journey."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                              <details id={"e-n-accordion-item-7873"} className={"e-n-accordion-item"}>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"4"} tabIndex={"-1"} aria-expanded={"false"} aria-controls={"e-n-accordion-item-7873"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {" What does being a DHA licensed platform mean? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7873"} className={"elementor-element elementor-element-ad1cc07 e-con-full e-flex e-con e-child"} data-id={"ad1cc07"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7873"} className={"elementor-element elementor-element-863b632 e-con-full e-flex e-con e-child"} data-id={"863b632"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-92721c6 elementor-widget elementor-widget-text-editor"} data-id={"92721c6"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"Nafsi had to meet high standards of security, performance & quality to acquire the DHA license. Adopting the high levels of care required by the user."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                              <details id={"e-n-accordion-item-7874"} className={"e-n-accordion-item"}>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"5"} tabIndex={"-1"} aria-expanded={"false"} aria-controls={"e-n-accordion-item-7874"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {" What conditions does Nafsi treat? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7874"} className={"elementor-element elementor-element-7155d8e e-con-full e-flex e-con e-child"} data-id={"7155d8e"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7874"} className={"elementor-element elementor-element-a4615dc e-con-full e-flex e-con e-child"} data-id={"a4615dc"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-c65975c elementor-widget elementor-widget-text-editor"} data-id={"c65975c"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"Our therapists specialize in providing consultation and professional help for a wide range of issues, including stress, anxiety, depression, grief, trauma, anger, addictions, sleeping disorders, parenting difficulties, relationship problems, family conflicts, and more."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                              <details id={"e-n-accordion-item-7875"} className={"e-n-accordion-item"}>
                                {" "}
                                <summary className={"e-n-accordion-item-title"} data-accordion-index={"6"} tabIndex={"-1"} aria-expanded={"false"} aria-controls={"e-n-accordion-item-7875"}>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-header"}>
                                    <div className={"e-n-accordion-item-title-text"}>
                                      {"  Does Nafsi offer mental health services for children? "}
                                    </div>
                                  </span>
                                  {" "}
                                  <span className={"e-n-accordion-item-title-icon"}>
                                    {" "}
                                    <span className={"e-opened"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#4D5154"} />
                                        <path d={"M26 26L16 16M26 16L16 26"} stroke={"#4D5154"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                    <span className={"e-closed"}>
                                      <svg xmlns={"http://www.w3.org/2000/svg"} width={"42"} height={"42"} viewBox={"0 0 42 42"} fill={"none"}>
                                        <rect x={"0.5"} y={"0.5"} width={"41"} height={"41"} rx={"19.5"} stroke={"#CACBCC"} />
                                        <path d={"M28.0711 20.9998H13.9289M21 13.9287V28.0708"} stroke={"#CACBCC"} strokeWidth={"1.5"} strokeLinecap={"round"} strokeLinejoin={"round"} />
                                      </svg>
                                    </span>
                                    {" "}
                                  </span>
                                  {" "}
                                </summary>
                                {" "}
                                <div role={"region"} aria-labelledby={"e-n-accordion-item-7875"} className={"elementor-element elementor-element-bfb7aa1 e-con-full e-flex e-con e-child"} data-id={"bfb7aa1"} data-element_type={"container"} data-e-type={"container"}>
                                  {" "}
                                  <div role={"region"} aria-labelledby={"e-n-accordion-item-7875"} className={"elementor-element elementor-element-90d4c6c e-con-full e-flex e-con e-child"} data-id={"90d4c6c"} data-element_type={"container"} data-e-type={"container"}>
                                    {" "}
                                    <div className={"elementor-element elementor-element-e01df9a elementor-widget elementor-widget-text-editor"} data-id={"e01df9a"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"text-editor.default"}>
                                      {" "}
                                      <p>
                                        {"Currently no. We are onboarding child psychiatrists, psychologists & therapists to provide this service. However, we have professionals that specialize in supporting and guiding parents."}
                                      </p>
                                      {" "}
                                    </div>
                                    {" "}
                                  </div>
                                  {" "}
                                </div>
                                {" "}
                              </details>
                              {" "}
                            </div>
                            {" "}
                          </div>
                          {" "}
                        </div>
                        {" "}
                      </div>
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
