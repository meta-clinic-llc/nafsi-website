import copyByLocale from "../../content/shared/article-back-link.json";

export default function ArticleBackLink({ locale }) {
  const copy = copyByLocale[locale];
  if (!copy) throw new Error("Unsupported article language");
  return (
    <div className={"elementor-element elementor-element-0cfbc3d elementor-widget elementor-widget-button"} data-id={"0cfbc3d"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"button.default"}>
      {" "}
      <a className={"elementor-button elementor-button-link elementor-size-sm"} href={copy.href}>
        {" "}
        <span className={"elementor-button-content-wrapper"}>
          {" "}
          <span className={"elementor-button-icon"}>
            {" "}
            <svg xmlns={"http://www.w3.org/2000/svg"} width={"24"} height={"24"} viewBox={"0 0 24 24"} fill={"none"}>
              <path d={"M6.75 15.75L3 12L6.75 8.25M3 12H21"} stroke={"#222222"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"} />
            </svg>
            {" "}
          </span>
          {" "}
          <span className={"elementor-button-text"}>
            {copy.text}
          </span>
          {" "}
        </span>
        {" "}
      </a>
      {" "}
    </div>
  );
}
