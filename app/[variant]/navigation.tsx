"use client";

import type { ComponentProps } from "react";

export function navigate(href: string) {
  const changedClause = window.location.pathname !== href.split("?")[0];
  if (location.pathname + location.search !== href) window.history.pushState(null, "", href);
  if (changedClause) window.scrollTo({ top: 0, behavior: "instant" });
}

export function BrowseLink({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return <a {...props} href={href} onClick={event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    navigate(href);
  }} />;
}
