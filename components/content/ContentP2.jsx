// /sample-page/
export default function ContentP2() {
  return (
    <div id={"content"} className={"site-content"}>
      {" "}
      <div className={"ast-container"}>
        {" "}
        <div id={"primary"} className={"content-area primary"}>
          {" "}
          <main id={"main"} className={"site-main"}>
            {" "}
            <article className={"post-2 page type-page status-publish ast-article-single"} id={"post-2"} itemType={"https://schema.org/CreativeWork"} itemScope>
              {" "}
              <header className={"entry-header ast-no-thumbnail"}>
                {" "}
                <h1 className={"entry-title"} itemProp={"headline"}>
                  {"Sample Page"}
                </h1>
                {" "}
              </header>
              {" "}
              {" "}
              <div className={"entry-content clear"} data-ast-blocks-layout={"true"} itemProp={"text"}>
                {" "}
                <p className={"wp-block-paragraph"}>
                  {"This is an example page. It’s different from a blog post because it will stay in one place and will show up in your site navigation (in most themes). Most people start with an About page that introduces them to potential site visitors. It might say something like this:"}
                </p>
                {" "}
                <blockquote className={"wp-block-quote is-layout-flow wp-block-quote-is-layout-flow"}>
                  {" "}
                  <p className={"wp-block-paragraph"}>
                    {"Hi there! I’m a bike messenger by day, aspiring actor by night, and this is my website. I live in Los Angeles, have a great dog named Jack, and I like piña coladas. (And gettin’ caught in the rain.)"}
                  </p>
                  {" "}
                </blockquote>
                {" "}
                <p className={"wp-block-paragraph"}>
                  {"…or something like this:"}
                </p>
                {" "}
                <blockquote className={"wp-block-quote is-layout-flow wp-block-quote-is-layout-flow"}>
                  {" "}
                  <p className={"wp-block-paragraph"}>
                    {"The XYZ Doohickey Company was founded in 1971, and has been providing quality doohickeys to the public ever since. Located in Gotham City, XYZ employs over 2,000 people and does all kinds of awesome things for the Gotham community."}
                  </p>
                  {" "}
                </blockquote>
                {" "}
                <p className={"wp-block-paragraph"}>
                  {"As a new WordPress user, you should go to "}
                  <a href={"https://cpanel.novomed.com/wp-admin/"}>
                    {"your dashboard"}
                  </a>
                  {" to delete this page and create new pages for your content. Have fun!"}
                </p>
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
