import ArticleBlocks from "./ArticleBlocks.mjs";
import ArticleBackLink from "./ArticleBackLink.jsx";

// Transitional React article body. The legacy class and data attributes are
// intentionally retained until the matching styles and interactions migrate.
export default function NativeArticleBody({ article }) {
  return (
    <div className="elementor-element elementor-element-e4ee62f e-flex e-con-boxed e-con e-parent" data-id="e4ee62f" data-element_type="container" data-e-type="container">
      <div className="e-con-inner">
        <div className="elementor-element elementor-element-985d141 e-con-full e-flex e-con e-child" data-id="985d141" data-element_type="container" data-e-type="container">
          <ArticleBackLink locale="en" />
          <div className="elementor-element elementor-element-8798af3 elementor-widget elementor-widget-button" data-id="8798af3" data-element_type="widget" data-e-type="widget" data-widget_type="button.default">
            <a className="elementor-button elementor-button-link elementor-size-sm" href={String(article.buttonHref)} id="share-button">
              <span className="elementor-button-content-wrapper">
                <span className="elementor-button-icon">
                        <svg xmlns={"http://www.w3.org/2000/svg"} width={"24"} height={"24"} viewBox={"0 0 24 24"} fill={"none"}>
                          <path d={"M17.3994 2C19.3876 2 21 3.62841 21 5.63672C20.9998 7.64486 19.3875 9.27246 17.3994 9.27246C16.399 9.2723 15.4942 8.8598 14.8418 8.19434L10.0635 11.0107C10.1514 11.3254 10.2002 11.6569 10.2002 12C10.2002 12.3423 10.152 12.6732 10.0645 12.9873L14.8447 15.8008C15.497 15.1374 16.4017 14.7275 17.4004 14.7275C19.3883 14.7278 20.9998 16.3553 21 18.3633C21 20.3715 19.3884 21.9998 17.4004 22C15.4122 22 13.7998 20.3716 13.7998 18.3633C13.7998 18.0192 13.8481 17.6866 13.9365 17.3711L9.15723 14.5576C8.50463 15.2233 7.6002 15.6367 6.59961 15.6367C4.61156 15.6365 3 14.0082 3 12C3 9.99182 4.61156 8.36349 6.59961 8.36328C7.5997 8.36328 8.5047 8.77529 9.15723 9.44043L13.9346 6.62402C13.847 6.31006 13.7998 5.97896 13.7998 5.63672C13.7998 3.62861 15.4115 2.00032 17.3994 2ZM17.4004 16.5459C16.775 16.5459 16.2232 16.8676 15.9004 17.3564C15.8869 17.3874 15.8727 17.4183 15.8555 17.4482C15.8383 17.4781 15.8187 17.5061 15.7988 17.5332C15.6719 17.7821 15.5997 18.0641 15.5996 18.3633C15.5996 19.3674 16.4063 20.1816 17.4004 20.1816C18.3943 20.1814 19.2002 19.3673 19.2002 18.3633C19.2 17.3594 18.3942 16.5461 17.4004 16.5459ZM6.59961 10.1816C5.60568 10.1819 4.7998 10.996 4.7998 12C4.7998 13.004 5.60568 13.8181 6.59961 13.8184C7.59372 13.8184 8.40039 13.0042 8.40039 12C8.40039 11.6708 8.31176 11.3631 8.16016 11.0967C8.15799 11.093 8.15545 11.0896 8.15332 11.0859C8.15182 11.0833 8.14991 11.0807 8.14844 11.0781C7.83501 10.5425 7.26 10.1816 6.59961 10.1816ZM17.3994 3.81836C16.4056 3.81868 15.5996 4.63276 15.5996 5.63672C15.5997 5.96551 15.6876 6.27303 15.8389 6.53906C15.8413 6.54305 15.8443 6.54674 15.8467 6.55078C15.8475 6.55229 15.8478 6.55416 15.8486 6.55566C16.1614 7.09261 16.738 7.45389 17.3994 7.4541C18.3934 7.4541 19.2 6.64071 19.2002 5.63672C19.2002 4.63256 18.3935 3.81836 17.3994 3.81836Z"} fill={"#222222"} />
                          <mask id={"mask0_96_7225"} style={{"maskType":"luminance"}} maskUnits={"userSpaceOnUse"} x={"3"} y={"2"} width={"18"} height={"20"}>
                            <path d={"M17.3994 2C19.3876 2 21 3.62841 21 5.63672C20.9998 7.64486 19.3875 9.27246 17.3994 9.27246C16.399 9.2723 15.4942 8.8598 14.8418 8.19434L10.0635 11.0107C10.1514 11.3254 10.2002 11.6569 10.2002 12C10.2002 12.3423 10.152 12.6732 10.0645 12.9873L14.8447 15.8008C15.497 15.1374 16.4017 14.7275 17.4004 14.7275C19.3883 14.7278 20.9998 16.3553 21 18.3633C21 20.3715 19.3884 21.9998 17.4004 22C15.4122 22 13.7998 20.3716 13.7998 18.3633C13.7998 18.0192 13.8481 17.6866 13.9365 17.3711L9.15723 14.5576C8.50463 15.2233 7.6002 15.6367 6.59961 15.6367C4.61156 15.6365 3 14.0082 3 12C3 9.99182 4.61156 8.36349 6.59961 8.36328C7.5997 8.36328 8.5047 8.77529 9.15723 9.44043L13.9346 6.62402C13.847 6.31006 13.7998 5.97896 13.7998 5.63672C13.7998 3.62861 15.4115 2.00032 17.3994 2ZM17.4004 16.5459C16.775 16.5459 16.2232 16.8676 15.9004 17.3564C15.8869 17.3874 15.8727 17.4183 15.8555 17.4482C15.8383 17.4781 15.8187 17.5061 15.7988 17.5332C15.6719 17.7821 15.5997 18.0641 15.5996 18.3633C15.5996 19.3674 16.4063 20.1816 17.4004 20.1816C18.3943 20.1814 19.2002 19.3673 19.2002 18.3633C19.2 17.3594 18.3942 16.5461 17.4004 16.5459ZM6.59961 10.1816C5.60568 10.1819 4.7998 10.996 4.7998 12C4.7998 13.004 5.60568 13.8181 6.59961 13.8184C7.59372 13.8184 8.40039 13.0042 8.40039 12C8.40039 11.6708 8.31176 11.3631 8.16016 11.0967C8.15799 11.093 8.15545 11.0896 8.15332 11.0859C8.15182 11.0833 8.14991 11.0807 8.14844 11.0781C7.83501 10.5425 7.26 10.1816 6.59961 10.1816ZM17.3994 3.81836C16.4056 3.81868 15.5996 4.63276 15.5996 5.63672C15.5997 5.96551 15.6876 6.27303 15.8389 6.53906C15.8413 6.54305 15.8443 6.54674 15.8467 6.55078C15.8475 6.55229 15.8478 6.55416 15.8486 6.55566C16.1614 7.09261 16.738 7.45389 17.3994 7.4541C18.3934 7.4541 19.2 6.64071 19.2002 5.63672C19.2002 4.63256 18.3935 3.81836 17.3994 3.81836Z"} fill={"white"} />
                          </mask>
                          <g mask={"url(#mask0_96_7225)"} />
                        </svg>
                </span>
                <span className="elementor-button-text">share</span>
              </span>
            </a>
          </div>
        </div>
        <div className="elementor-element elementor-element-744955a e-con-full e-flex e-con e-child" data-id="744955a" data-element_type="container" data-e-type="container">
          <div className="elementor-element elementor-element-419bc70 elementor-widget elementor-widget-html" data-id="419bc70" data-element_type="widget" data-e-type="widget" data-widget_type="html.default">
            <script src="/nafsi-article-share.js" defer />
          </div>
          <div className="elementor-element elementor-element-d904a1d elementor-widget elementor-widget-image" data-id="d904a1d" data-element_type="widget" data-e-type="widget" data-widget_type="image.default">
            <picture>
              <source type="image/avif" srcSet={String(article.imageSrcset)} sizes={String(article.imageSizes)} />
              <source type="image/webp" srcSet={String(article.imageSrcset2)} sizes={String(article.imageSizes2)} />
              <img decoding="async" loading="lazy" width={String(article.imageWidth)} height={String(article.imageHeight)} src={new String(String(article.imageSrc))} className={String(article.imageClass)} alt={String(article.imageAlt)} srcSet={new String(String(article.imageSrcset3))} sizes={String(article.imageSizes3)} />
            </picture>
          </div>
          <div className="elementor-element elementor-element-3839ad7 elementor-widget elementor-widget-theme-post-title elementor-page-title elementor-widget-heading" data-id="3839ad7" data-element_type="widget" data-e-type="widget" data-widget_type="theme-post-title.default">
            <h1 className="elementor-heading-title elementor-size-default">{String(article.postTitleText)}</h1>
          </div>
          <div className="elementor-element elementor-element-f9e6b53 elementor-widget elementor-widget-theme-post-content" data-id="f9e6b53" data-element_type="widget" data-e-type="widget" data-widget_type="theme-post-content.default"><ArticleBlocks blocks={article.bodyBlocks} /></div>
        </div>
      </div>
    </div>
  );
}
