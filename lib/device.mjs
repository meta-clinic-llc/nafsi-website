// Same rule as WordPress wp_is_mobile(), which Astra uses for body classes.
export function isMobileAgent(agent = "") {
  return /Mobile|Android|Silk\/|Kindle|BlackBerry|Opera Mini|Opera Mobi/.test(agent);
}

export function deviceBodyClass(className = "", mobile) {
  const classes = className.split(/\s+/).filter(c => c && c !== "ast-desktop" && c !== "ast-header-break-point");
  // Astra puts the device class at the position WordPress emitted it.
  const original = className.split(/\s+/);
  const at = original.findIndex(c => c === "ast-desktop" || c === "ast-header-break-point");
  if (at === -1) return className;
  classes.splice(at, 0, mobile ? "ast-header-break-point" : "ast-desktop");
  return classes.join(" ");
}
