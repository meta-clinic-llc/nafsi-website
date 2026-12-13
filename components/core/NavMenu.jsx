// Elementor nav-menu items with WordPress "current item" logic.
import { reactProps } from "../../lib/html-attrs.mjs";
import { canonicalSiteHref } from "../../lib/therapist-urls.mjs";


function Item({ item, p }) {
  const liClasses = item.li.class.split(" ");
  const aAttrs = { ...item.a, href: canonicalSiteHref(item.a.href) };
  let active = false;
  let current = false;
  if (item.lang) {
    // The language link is page data: the translation, or the other home page.
    aAttrs.href = canonicalSiteHref(p.langHref ?? item.fallbackHref);
    if (p.langMissing) liClasses.splice(liClasses.findIndex(c => /^lang-item-[a-z]{2}$/.test(c)) + 1, 0, "no-translation");
  } else if (aAttrs.href && aAttrs.href.split("#")[0] === canonicalSiteHref(p.path)
    && (!item.a.href.includes("#") || liClasses.includes("menu-item-home"))) {
    // Fragment links only count on the front page (WordPress front-page rule).
    // WordPress marks items whose URL (without fragment) is the current page.
    current = true;
    const anchor = item.a.href.includes("#");
    const at = liClasses.findLastIndex(c => /^menu-item-\d+$/.test(c));
    const added = liClasses.includes("menu-item-type-post_type")
      ? ["current-menu-item", "page_item", `page-item-${p.postId}`, "current_page_item"]
      : liClasses.includes("menu-item-home") ? ["current-menu-item", "current_page_item"] : ["current-menu-item"];
    liClasses.splice(at, 0, ...added);
    active = !anchor;
  }
  const { class: aClass, ...restA } = aAttrs;
  const anchorClass = active ? aClass.replace(/\belementor-item\b/, "elementor-item elementor-item-active") : aClass;
  return (
    <li {...reactProps({ ...item.li, class: liClasses.join(" ") })}>
      <a {...reactProps(restA)} {...(current ? { "aria-current": "page" } : {})} className={anchorClass}>{item.label}</a>
      {item.sub && <ul {...reactProps(item.sub.attrs)}>{item.sub.items.map((sub, i) => <Item key={i} item={sub} p={p} />)}</ul>}
    </li>
  );
}

export default function NavMenu({ menu, p }) {
  const children = [];
  let index = 0;
  menu.gaps.forEach((gap, i) => {
    if (gap === null) { const item = menu.items[index++]; children.push(<Item key={i} item={item} p={p} />); }
    else children.push(gap);
  });
  return <ul {...reactProps(menu.attrs)}>{children}</ul>;
}
