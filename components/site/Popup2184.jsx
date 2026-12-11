import NavMenu from "../core/NavMenu.jsx";
import menus from "../../content/site/menus.json";

export default function Popup2184({ p }) {
  return (
    <div data-elementor-type={"popup"} data-elementor-id={"2184"} className={"elementor elementor-2184 elementor-location-popup"} data-elementor-settings={"{\"entrance_animation_mobile\":\"slideInDown\",\"exit_animation_mobile\":\"slideInDown\",\"a11y_navigation\":\"yes\",\"timing\":[]}"} data-elementor-post-type={"elementor_library"}>
      {" "}
      <div className={"elementor-element elementor-element-451d8cc elementor-hidden-desktop elementor-hidden-tablet e-flex e-con-boxed e-con e-parent"} data-id={"451d8cc"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
        {" "}
        <div className={"e-con-inner"}>
          {" "}
          <div className={"elementor-element elementor-element-c7bce88 elementor-widget elementor-widget-image"} data-id={"c7bce88"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"image.default"}>
            {" "}
            <a href={String(p.path)}>
              {" "}
              <img decoding={"async"} loading={"lazy"} width={"1024"} height={"271"} src={new String("/wp-content/uploads/2026/08/Vector-25.svg")} className={"attachment-large size-large wp-image-1660"} alt={"light logo nafsi health"} />
              {" "}
            </a>
            {" "}
          </div>
          {" "}
          <div className={"elementor-element elementor-element-a19d5fb elementor-nav-menu__align-center elementor-nav-menu--dropdown-none elementor-widget elementor-widget-nav-menu"} data-id={"a19d5fb"} data-element_type={"widget"} data-e-type={"widget"} data-settings={"{\"layout\":\"vertical\",\"submenu_icon\":{\"value\":\"<svg aria-hidden=\\\"true\\\" class=\\\"e-font-icon-svg e-fas-caret-down\\\" viewBox=\\\"0 0 320 512\\\" xmlns=\\\"http:\\/\\/www.w3.org\\/2000\\/svg\\\"><path d=\\\"M31.3 192h257.3c17.8 0 26.7 21.5 14.1 34.1L174.1 354.8c-7.8 7.8-20.5 7.8-28.3 0L17.2 226.1C4.6 213.5 13.5 192 31.3 192z\\\"><\\/path><\\/svg>\",\"library\":\"fa-solid\"}}"} data-widget_type={"nav-menu.default"}>
            {" "}
            <nav aria-label={"Menu"} className={"elementor-nav-menu--main elementor-nav-menu__container elementor-nav-menu--layout-vertical e--pointer-none"}>
              {" "}
<NavMenu menu={menus["2184/menu-1-a19d5fb"]} p={p} />
              {" "}
            </nav>
            {" "}
            <nav className={"elementor-nav-menu--dropdown elementor-nav-menu__container"} aria-hidden={"true"}>
              {" "}
<NavMenu menu={menus["2184/menu-2-a19d5fb"]} p={p} />
              {" "}
            </nav>
            {" "}
          </div>
          {" "}
          <div className={"elementor-element elementor-element-195e54c elementor-mobile-align-center elementor-widget elementor-widget-button"} data-id={"195e54c"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"button.default"}>
            {" "}
            <a className={"elementor-button elementor-button-link elementor-size-sm"} href={"https://onelink.to/z798kn"}>
              {" "}
              <span className={"elementor-button-content-wrapper"}>
                {" "}
                <span className={"elementor-button-text"}>
                  {" احصل على التطبيق"}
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
    </div>
  );
}
