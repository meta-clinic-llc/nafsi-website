import resources from "../../content/shared/emergency-resources.json";

export default function EmergencyResources({ locale }) {
  const copy = resources[locale];
  if (!copy) throw new Error(`Unknown emergency locale: ${locale}`);
  if (copy.approvalStatus !== 'approved') return null;
  return (
/* BEGIN EMERGENCY MARKUP */
            <div className={"elementor-element elementor-element-ed400aa e-con-full e-flex e-con e-child"} data-id={"ed400aa"} data-element_type={"container"} data-e-type={"container"}>
              {" "}
              <div className={"elementor-element elementor-element-937fdc4 e-con-full e-flex e-con e-child"} data-id={"937fdc4"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
                {" "}
                <div className={"elementor-element elementor-element-28aa00d elementor-widget elementor-widget-heading"} data-id={"28aa00d"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"heading.default"}>
                  {" "}
                  <h2 className={"elementor-heading-title elementor-size-default"}>
                    {copy.heading}
                  </h2>
                  {" "}
                </div>
                {" "}
                <div className={"elementor-element elementor-element-545eda4 elementor-widget elementor-widget-icon-box"} data-id={"545eda4"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"icon-box.default"}>
                  {" "}
                  <div className={"elementor-icon-box-wrapper"}>
                    {" "}
                    <div className={"elementor-icon-box-content"}>
                      {" "}
                      <h3 className={"elementor-icon-box-title"}>
                        {" "}
                        <span>
                          {copy.supportTitle}
                        </span>
                        {" "}
                      </h3>
                      {" "}
                      <p className={"elementor-icon-box-description"}>
                        {copy.supportText}
                      </p>
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                </div>
                {" "}
                <div className={"elementor-element elementor-element-33b1931 elementor-widget elementor-widget-icon-box"} data-id={"33b1931"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"icon-box.default"}>
                  {" "}
                  <div className={"elementor-icon-box-wrapper"}>
                    {" "}
                    <div className={"elementor-icon-box-content"}>
                      {" "}
                      <h3 className={"elementor-icon-box-title"}>
                        {" "}
                        <span>
                          {copy.crisisTitle}
                        </span>
                        {" "}
                      </h3>
                      {" "}
                      <p className={"elementor-icon-box-description"}>
                        {copy.crisisText}
                      </p>
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                </div>
                {" "}
                <div className={"elementor-element elementor-element-b261da4 elementor-align-justify elementor-widget elementor-widget-button"} data-id={"b261da4"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"button.default"}>
                  {" "}
                  <a className={"elementor-button elementor-button-link elementor-size-sm"} href={copy.buttonHref}>
                    {" "}
                    <span className={"elementor-button-content-wrapper"}>
                      {" "}
                      <span className={"elementor-button-text"}>
                        {copy.buttonText}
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
/* END EMERGENCY MARKUP */
  );
}
