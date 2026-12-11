// HTML attribute names/values -> React props. Shared by the build tools and
// the runtime components that render markup stored as data.

const reactNames = {
  class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly",
  maxlength: "maxLength", minlength: "minLength", colspan: "colSpan", rowspan: "rowSpan",
  srcset: "srcSet", crossorigin: "crossOrigin", autocomplete: "autoComplete",
  autoplay: "autoPlay", playsinline: "playsInline", frameborder: "frameBorder",
  allowfullscreen: "allowFullScreen", datetime: "dateTime", enctype: "encType",
  novalidate: "noValidate", itemscope: "itemScope", itemtype: "itemType", itemprop: "itemProp",
  referrerpolicy: "referrerPolicy", "accept-charset": "acceptCharset",
  "http-equiv": "httpEquiv", contenteditable: "contentEditable", spellcheck: "spellCheck",
  accesskey: "accessKey", charset: "charSet", cellpadding: "cellPadding", cellspacing: "cellSpacing",
  inputmode: "inputMode", enterkeyhint: "enterKeyHint", formnovalidate: "formNoValidate",
  usemap: "useMap", hreflang: "hrefLang", "xlink:href": "xlinkHref", "xmlns:xlink": "xmlnsXlink",
  "xml:space": "xmlSpace", "xlink:title": "xlinkTitle", nomodule: "noModule", popovertarget: "popoverTarget",
  imagesrcset: "imageSrcSet", imagesizes: "imageSizes",
};

// fetchpriority stays lowercase: React 19 would otherwise add an image preload link.
// React renders these as boolean attributes.
export const booleanAttributes = new Set(["allowfullscreen", "async", "autofocus", "autoplay", "checked",
  "controls", "default", "defer", "disabled", "formnovalidate", "hidden", "itemscope", "loop", "multiple",
  "muted", "nomodule", "novalidate", "open", "playsinline", "readonly", "required", "reversed", "selected"]);

const camel = name => name.replace(/[-:]([a-z])/g, (_, c) => c.toUpperCase());

export function propName(name, inSvg = false) {
  if (name.startsWith("data-") || name.startsWith("aria-")) return name;
  if (reactNames[name]) return reactNames[name];
  if (inSvg && /[-:]/.test(name)) return camel(name);
  return name;
}

export function styleObject(css) {
  const result = {};
  for (const declaration of css.split(/;(?![^(]*\))/)) {
    const index = declaration.indexOf(":");
    if (index === -1) continue;
    const property = declaration.slice(0, index).trim();
    const value = declaration.slice(index + 1).trim();
    if (!property) continue;
    const key = property.startsWith("--") ? property
      : property.toLowerCase().replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    result[key] = value;
  }
  return result;
}

// Attribute map (as stored in content JSON) -> React props.
export function reactProps(attrs = {}, inSvg = false) {
  const props = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "style") props.style = styleObject(value);
    else if (booleanAttributes.has(name) && !inSvg) props[propName(name)] = true;
    else props[propName(name, inSvg)] = value;
  }
  return props;
}
