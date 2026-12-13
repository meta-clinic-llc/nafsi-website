import { Fragment } from "react";
import NewsContent from "../core/NewsContent.mjs";
import NewsSpotlightIntro from "../core/NewsSpotlightIntro.jsx";
import NewsShareAnchor from "../core/NewsShareAnchor.jsx";
import * as Cards from "./cards/index.js";

export default function SinglePost3172({ p }) {
  return (
    <div id={"content"} className={"site-content"}>
      <script dangerouslySetInnerHTML={{ __html: "\ndocument.addEventListener('DOMContentLoaded', function () {\n  const shareBtn = document.getElementById('share-button');\n  if (!shareBtn) return;\n  shareBtn.addEventListener('click', function (event) {\n    event.preventDefault();\n    navigator.clipboard.writeText(window.location.href).then(function () {\n      const text = shareBtn.querySelector('.elementor-button-text');\n      const target = text || shareBtn;\n      const original = target.innerText;\n      target.innerText = 'Copied!';\n      setTimeout(function () { target.innerText = original; }, 2000);\n    }).catch(function (error) { console.error('Could not copy text: ', error); });\n  });\n});\n" }} />
      {" "}
      <div className={"ast-container"}>
        {" "}
        <div id={"primary"} className={"content-area primary"}>
          {" "}
          <main id={"main"} className={"site-main"}>
            {" "}
            <div data-elementor-type={"single-post"} data-elementor-id={"3172"} className={String(p.postClass)} data-elementor-post-type={"elementor_library"}>
              {" "}
              <div className={"elementor-element elementor-element-6cd0334 e-flex e-con-boxed e-con e-parent"} data-id={"6cd0334"} data-element_type={"container"} data-e-type={"container"}>
                {" "}
                <div className={"e-con-inner"}>
                  {" "}
                  <div className={"elementor-element elementor-element-c61faaa e-con-full e-flex e-con e-child"} data-id={"c61faaa"} data-element_type={"container"} data-e-type={"container"}>
                    {" "}
                    <div className={"elementor-element elementor-element-bb2ad5a elementor-widget elementor-widget-button"} data-id={"bb2ad5a"} data-element_type={"widget"} data-e-type={"widget"} data-widget_type={"button.default"}>
                      {" "}
                      <NewsShareAnchor locale={"ar"} href={p.buttonHref} />
                      {" "}
                    </div>
                    {" "}
                  </div>
                  {" "}
                  <div className={"elementor-element elementor-element-1d588dc e-con-full e-flex e-con e-child"} data-id={"1d588dc"} data-element_type={"container"} data-e-type={"container"} ><NewsContent content={p.newsContent} locale={"ar"} /></div>
                  {" "}
                </div>
                {" "}
              </div>
              {" "}
              <div className={"elementor-element elementor-element-1bfb424 e-flex e-con-boxed e-con e-child"} data-id={"1bfb424"} data-element_type={"container"} data-e-type={"container"} data-settings={"{\"background_background\":\"classic\"}"}>
                {" "}
                <div className={"e-con-inner"}>
                  {" "}
                  <NewsSpotlightIntro locale={"ar"} />
                  <div className={"elementor-element elementor-element-3eeaaac elementor-widget__width-inherit elementor-widget elementor-widget-loop-carousel"} data-id={"3eeaaac"} data-element_type={"widget"} data-e-type={"widget"} data-settings={"{\"template_id\":\"2371\",\"slides_to_show\":\"2\",\"image_spacing_custom\":{\"unit\":\"px\",\"size\":32,\"sizes\":[]},\"_skin\":\"post\",\"slides_to_show_tablet\":\"2\",\"slides_to_show_mobile\":\"1\",\"slides_to_scroll\":\"1\",\"edit_handle_selector\":\".elementor-loop-container\",\"autoplay\":\"yes\",\"autoplay_speed\":5000,\"pause_on_hover\":\"yes\",\"pause_on_interaction\":\"yes\",\"infinite\":\"yes\",\"speed\":500,\"offset_sides\":\"none\",\"image_spacing_custom_tablet\":{\"unit\":\"px\",\"size\":\"\",\"sizes\":[]},\"image_spacing_custom_mobile\":{\"unit\":\"px\",\"size\":\"\",\"sizes\":[]}}"} data-widget_type={"loop-carousel.post"}>
                    {" "}
                    <div className={"swiper elementor-loop-container elementor-grid"} role={"list"} dir={"ltr"}>
                      {" "}
                      <div className={"swiper-wrapper"} aria-live={"off"}>
                        {" "}
                        <style id={"loop-2371"} dangerouslySetInnerHTML={{ __html: ".elementor-2371 .elementor-element.elementor-element-5e32427{--display:flex;--flex-direction:row;--container-widget-width:initial;--container-widget-height:100%;--container-widget-flex-grow:1;--container-widget-align-self:stretch;--flex-wrap-mobile:wrap;--gap:23px 23px;--row-gap:23px;--column-gap:23px;--border-radius:32px 32px 32px 32px;--padding-top:24px;--padding-bottom:24px;--padding-left:24px;--padding-right:24px;}.elementor-2371 .elementor-element.elementor-element-5e32427:not(.elementor-motion-effects-element-type-background), .elementor-2371 .elementor-element.elementor-element-5e32427 > .elementor-motion-effects-container > .elementor-motion-effects-layer{background-color:#FFFFFF;}.elementor-2371 .elementor-element.elementor-element-9e0a63b{--display:flex;--justify-content:space-between;--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;}.elementor-2371 .elementor-element.elementor-element-505f2e5{--display:flex;--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;}.elementor-widget-theme-post-title .elementor-heading-title{font-family:var( --e-global-typography-primary-font-family ), Readex Pro;font-size:var( --e-global-typography-primary-font-size );font-weight:var( --e-global-typography-primary-font-weight );color:var( --e-global-color-primary );}.elementor-2371 .elementor-element.elementor-element-6010a14 .elementor-heading-title{font-family:\"Readex Pro\", Readex Pro;font-size:18px;font-weight:400;color:#222222;}.elementor-widget-text-editor{font-family:var( --e-global-typography-text-font-family ), Readex Pro;font-weight:var( --e-global-typography-text-font-weight );color:var( --e-global-color-text );}.elementor-widget-text-editor.elementor-drop-cap-view-stacked .elementor-drop-cap{background-color:var( --e-global-color-primary );}.elementor-widget-text-editor.elementor-drop-cap-view-framed .elementor-drop-cap, .elementor-widget-text-editor.elementor-drop-cap-view-default .elementor-drop-cap{color:var( --e-global-color-primary );border-color:var( --e-global-color-primary );}.elementor-2371 .elementor-element.elementor-element-75a839c{font-family:\"Readex Pro\", Readex Pro;font-size:12px;font-weight:300;color:#222222;}.elementor-widget-button .elementor-button{background-color:var( --e-global-color-accent );font-family:var( --e-global-typography-accent-font-family ), Readex Pro;font-weight:var( --e-global-typography-accent-font-weight );}.elementor-2371 .elementor-element.elementor-element-dd8479a .elementor-button{background-color:#61CE7000;font-family:\"Readex Pro\", Readex Pro;font-size:16px;font-weight:300;text-shadow:0px 2px 10px rgba(0, 0, 0, 0.0784313725490196);fill:#25A6AA;color:#25A6AA;border-style:solid;border-width:1px 1px 1px 1px;border-color:#25A6AA;border-radius:16px 16px 16px 16px;padding:14px 24px 14px 24px;}.elementor-2371 .elementor-element.elementor-element-dd8479a .elementor-button:hover, .elementor-2371 .elementor-element.elementor-element-dd8479a .elementor-button:focus{background-color:#25A6AA;color:#FFFFFF;}.elementor-2371 .elementor-element.elementor-element-dd8479a .elementor-button:hover svg, .elementor-2371 .elementor-element.elementor-element-dd8479a .elementor-button:focus svg{fill:#FFFFFF;}.elementor-2371 .elementor-element.elementor-element-31032bd{--display:flex;--min-height:296px;--justify-content:flex-end;border-style:solid;--border-style:solid;border-width:1px 1px 1px 1px;--border-top-width:1px;--border-right-width:1px;--border-bottom-width:1px;--border-left-width:1px;border-color:#A6A8A9;--border-color:#A6A8A9;--border-radius:18px 18px 18px 18px;--padding-top:28px;--padding-bottom:28px;--padding-left:28px;--padding-right:28px;}.elementor-2371 .elementor-element.elementor-element-b011320{--display:flex;--position:absolute;--min-height:296px;--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;top:0px;}body:not(.rtl) .elementor-2371 .elementor-element.elementor-element-b011320{left:0px;}body.rtl .elementor-2371 .elementor-element.elementor-element-b011320{right:0px;}.elementor-widget-image .widget-image-caption{color:var( --e-global-color-text );font-family:var( --e-global-typography-text-font-family ), Readex Pro;font-weight:var( --e-global-typography-text-font-weight );}body:not(.rtl) .elementor-2371 .elementor-element.elementor-element-75ef9f7{left:0px;}body.rtl .elementor-2371 .elementor-element.elementor-element-75ef9f7{right:0px;}.elementor-2371 .elementor-element.elementor-element-75ef9f7{top:0px;}.elementor-2371 .elementor-element.elementor-element-75ef9f7 img{width:100%;height:296px;object-fit:cover;object-position:center center;}.elementor-2371 .elementor-element.elementor-element-d73f310{--display:flex;--position:absolute;--min-height:296px;top:0px;}body:not(.rtl) .elementor-2371 .elementor-element.elementor-element-d73f310{left:0px;}body.rtl .elementor-2371 .elementor-element.elementor-element-d73f310{right:0px;}.elementor-2371 .elementor-element.elementor-element-2a388ed{--display:flex;--flex-direction:row;--container-widget-width:initial;--container-widget-height:100%;--container-widget-flex-grow:1;--container-widget-align-self:stretch;--flex-wrap-mobile:wrap;--justify-content:space-around;--gap:0px 0px;--row-gap:0px;--column-gap:0px;--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;}.elementor-2371 .elementor-element.elementor-element-22d47d2{--display:flex;--justify-content:center;--align-items:flex-start;--container-widget-width:calc( ( 1 - var( --container-widget-flex-grow ) ) * 100% );--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;}.elementor-2371 .elementor-element.elementor-element-fb1a284{text-align:center;}.elementor-2371 .elementor-element.elementor-element-fb1a284 img{width:90%;}.elementor-2371 .elementor-element.elementor-element-86ee674{--display:flex;--justify-content:center;--align-items:flex-end;--container-widget-width:calc( ( 1 - var( --container-widget-flex-grow ) ) * 100% );--padding-top:0px;--padding-bottom:0px;--padding-left:0px;--padding-right:0px;}.elementor-2371 .elementor-element.elementor-element-48eeab4{font-family:\"Readex Pro\", Readex Pro;font-size:10px;font-weight:300;color:#838587;}@media(max-width:1024px){.elementor-widget-theme-post-title .elementor-heading-title{font-size:var( --e-global-typography-primary-font-size );}}@media(max-width:767px){.elementor-2371 .elementor-element.elementor-element-5e32427{--flex-direction:column-reverse;--container-widget-width:100%;--container-widget-height:initial;--container-widget-flex-grow:0;--container-widget-align-self:initial;--flex-wrap-mobile:wrap;--gap:19px 19px;--row-gap:19px;--column-gap:19px;--padding-top:18px;--padding-bottom:18px;--padding-left:18px;--padding-right:18px;}.elementor-widget-theme-post-title .elementor-heading-title{font-size:var( --e-global-typography-primary-font-size );}.elementor-2371 .elementor-element.elementor-element-6010a14 .elementor-heading-title{font-size:16px;}.elementor-2371 .elementor-element.elementor-element-22d47d2{--width:50%;}.elementor-2371 .elementor-element.elementor-element-fb1a284 img{width:98.64168548584px;}.elementor-2371 .elementor-element.elementor-element-86ee674{--width:50%;}.elementor-2371 .elementor-element.elementor-element-48eeab4{font-size:8px;}}@media(min-width:768px){.elementor-2371 .elementor-element.elementor-element-9e0a63b{--width:40%;}.elementor-2371 .elementor-element.elementor-element-31032bd{--width:60%;}}/* Start custom CSS for theme-post-title, class: .elementor-element-6010a14 */.elementor-2371 .elementor-element.elementor-element-6010a14 {\n    display: -webkit-box;\n    -webkit-line-clamp: 2;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n}/* End custom CSS */\n/* Start custom CSS for text-editor, class: .elementor-element-75a839c */.elementor-2371 .elementor-element.elementor-element-75a839c {\n    display: -webkit-box;\n    -webkit-line-clamp: 4;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n}/* End custom CSS */\n/* Start custom CSS for container, class: .elementor-element-d73f310 */.elementor-2371 .elementor-element.elementor-element-d73f310{\n    background: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.435484) 38.05%, #FFFFFF 78.17%);\n\n}/* End custom CSS */\n/* Start custom CSS for container, class: .elementor-element-31032bd */.elementor-2371 .elementor-element.elementor-element-31032bd{\n    overflow: hidden !important;\n}/* End custom CSS */" }} />
                        {" "}
                        {p.cards.map(({ card, ...c }, i) => { const Card = Cards[card]; return <Fragment key={i}><Card p={c} />{" "}</Fragment>; })}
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
