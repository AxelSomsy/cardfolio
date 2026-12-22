import "./globals.css";
import type { Metadata } from "next";
import SiteNavigation from "@/components/SiteNavigation";

export const metadata: Metadata = {
  title: "Cardfolio — Game Design Portfolio",
  description: "A portfolio of collectible card game creations."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><div className="site-frame"><SiteNavigation/><div className="site-content">{children}</div></div></body></html>;
}
