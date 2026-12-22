"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SiteNavigation() {
  const pathname = usePathname();
  const articles = pathname === "/articles" || pathname.startsWith("/articles/");
  const collection = pathname === "/" || pathname.startsWith("/card/");
  return <aside className="site-sidebar">
    <nav aria-label="Main navigation" className="site-menu">
      <Link href="/" className={collection ? "site-menu-link active" : "site-menu-link"} aria-current={collection ? (pathname === "/" ? "page" : "location") : undefined}>
        <span className="menu-icon menu-icon-cards" aria-hidden="true"/>Cardfolio
      </Link>
      <Link href="/articles" className={articles ? "site-menu-link active" : "site-menu-link"} aria-current={articles ? (pathname === "/articles" ? "page" : "location") : undefined}>
        <span className="menu-icon menu-icon-article" aria-hidden="true"/>Articles
      </Link>
    </nav>
  </aside>;
}
