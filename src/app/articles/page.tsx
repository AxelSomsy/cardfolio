import Link from "next/link";
import type { Metadata } from "next";
import { articles } from "@/lib/articles";

export const metadata: Metadata = { title: "Articles — Cardfolio", description: "Game design articles, rules and project insights by Axel Somsy." };

export default function ArticlesPage() {
  return <main className="shell articles-page">
    <header className="article-heading"><p className="eyebrow">AXEL SOMSY · GAME DESIGN</p><h1>Articles</h1></header>
    <div className="article-list">
      {articles.map(article => <Link key={article.href} href={article.href} className="article-preview">
        <div className="article-preview-art"><img src={article.cards.hero.image} alt="Zagreus hero card" loading="eager"/></div>
        <div className="article-preview-copy"><p className="eyebrow">HADES · GAME RULES</p><h2>{article.title}</h2><p>{article.summary}</p><span className="article-read">Read article →</span></div>
      </Link>)}
    </div>
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
