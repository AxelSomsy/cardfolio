import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cardfolio — Game Design Portfolio",
  description: "A portfolio of collectible card game creations."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
