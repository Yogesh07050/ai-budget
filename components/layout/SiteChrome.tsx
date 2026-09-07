"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Renders the site chrome everywhere except the embeddable widget routes.
 *
 * `/embed/*` is designed to be iframed into other people's pages, where a
 * navbar, footer, and command palette would be noise. The slots are passed in
 * as already-rendered nodes from the server layout, so Footer stays a server
 * component rather than being pulled into the client bundle by this file.
 */
export function SiteChrome({
  navbar,
  footer,
  palette,
  children,
}: {
  navbar: ReactNode;
  footer: ReactNode;
  palette: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const isEmbed = pathname?.startsWith("/embed") ?? false;

  if (isEmbed) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      {navbar}
      <main className="flex-1">{children}</main>
      {footer}
      {palette}
    </>
  );
}
