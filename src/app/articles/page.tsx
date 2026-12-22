"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { supabase } from "@/lib/supabase";
import { articleListFields, articleTitle, localizedArticle, articlePath, safeArticleUrl, type ArticleListItem } from "@/lib/articles";

export default function ArticlesPage() {
  const [articles,setArticles] = useState<ArticleListItem[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(()=>{
    let active=true;
    async function load(){
      const {data,error}=await supabase.from("article_publications").select(articleListFields).eq("status","published").order("published_at",{ascending:false});
      if(!active)return;
      if(error)setError("Unable to load articles. Please try refreshing.");
      else setArticles((data??[]) as ArticleListItem[]);
      setLoading(false);
    }
    void load();
    return()=>{active=false};
  },[]);
  return <main className="shell articles-page">
    <header className="article-heading"><p className="eyebrow">AXEL SOMSY · GAME DESIGN</p><h1>Articles</h1></header>
    {loading?<p className="muted" role="status">Loading articles…</p>:error?<p role="alert" className="notice error">{error}</p>:articles.length===0?<p className="muted">No published articles yet.</p>:
      <div className="article-list">{articles.map(article=>{
        const cover=safeArticleUrl(article.cover_url);
        const language=article.publish_en?"en":"fr";
        const content=localizedArticle(article,language);
        return <Link key={article.id} href={articlePath(article.slug)} className={"article-preview"+(!cover?" no-cover":"")}>
          {cover&&<div className="article-preview-art"><img src={cover} alt={content.title} loading="lazy"/></div>}
          <div className="article-preview-copy" lang={language}>{content.category&&<p className="eyebrow">{content.category}</p>}<h2>{articleTitle(content)}</h2>{content.summary&&<p>{content.summary}</p>}<span className="article-read">{language==="fr"?"Lire l’article →":"Read article →"}</span></div>
        </Link>;
      })}</div>}
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
