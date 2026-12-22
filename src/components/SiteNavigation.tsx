"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAdminSession } from "@/lib/use-admin-session";

export default function SiteNavigation() {
  const pathname = usePathname();
  const articles = pathname === "/articles" || pathname.startsWith("/articles/");
  const collection = pathname === "/" || pathname.startsWith("/card/");
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  const { isAdmin } = useAdminSession();
  const [expanded,setExpanded] = useState<boolean|null>(null);
  const showAdmin = expanded ?? admin;
  return <aside className="site-sidebar">
    <nav aria-label="Main navigation" className="site-menu">
      <Link href="/" className={collection ? "site-menu-link active" : "site-menu-link"} aria-current={collection ? (pathname === "/" ? "page" : "location") : undefined}>
        <span className="menu-icon menu-icon-cards" aria-hidden="true"/>Cardfolio
      </Link>
      <Link href="/articles" className={articles ? "site-menu-link active" : "site-menu-link"} aria-current={articles ? (pathname === "/articles" ? "page" : "location") : undefined}>
        <span className="menu-icon menu-icon-article" aria-hidden="true"/>Articles
      </Link>
      {isAdmin && <div className="site-admin-group">
        <button type="button" className={"site-menu-link site-admin-toggle" + (admin ? " active" : "")} aria-expanded={showAdmin} aria-controls="admin-navigation" onClick={()=>setExpanded(!showAdmin)}><span className="menu-icon menu-icon-admin" aria-hidden="true"/>Administration<span className="site-admin-chevron" aria-hidden="true">{showAdmin ? "−" : "+"}</span></button>
        {showAdmin && <div id="admin-navigation" className="site-admin-links"><Link href="/admin" className={pathname === "/admin" ? "active" : ""} aria-current={pathname === "/admin" ? "page" : undefined}>Cardfolio admin</Link><Link href="/admin/articles" className={pathname === "/admin/articles" ? "active" : ""} aria-current={pathname === "/admin/articles" ? "page" : undefined}>Article admin</Link></div>}
      </div>}
    </nav>
  </aside>;
}
