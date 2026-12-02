"use client";
import React, { useState } from "react";

/** The URL is the current browser URL; CMS content cannot choose a share target. */
export default function ShareButton({ locale, title }) {
  const [notice, setNotice] = useState("");
  const ar = locale === "ar";
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice(ar ? "تم نسخ الرابط" : "Link copied");
    } catch (error) {
      if (error?.name !== "AbortError") setNotice(ar ? "تعذر نسخ الرابط" : "Could not copy link");
    }
  }
  return React.createElement("span", { className: "article-share" },
    React.createElement("button", { type: "button", className: "article-share__button", onClick: share },
      React.createElement("span", { "aria-hidden": true }, "↗"), " ", ar ? "مشاركة" : "share"),
    React.createElement("span", { role: "status", className: "article-share__status" }, notice));
}
