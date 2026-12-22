"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect,useState } from "react";
import { supabase } from "@/lib/supabase";
import { articleFields,articleTitle,type Article } from "@/lib/articles";
import ArticleMarkdown from "@/components/ArticleMarkdown";

export default function PublishedArticlePage() {
  const { slug }=useParams<{slug:string}>();
  const [article,setArticle]=useState<Article|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    setLoading(true);setError("");setArticle(null);
    async function load(){
      const {data,error}=await supabase.from("articles").select(articleFields).eq("slug",slug).eq("status","published").maybeSingle();
      if(!active)return;
      if(error)setError("Unable to load this article. Please try refreshing.");
      else if(!data)setError("This article is not available.");
      else setArticle(data as Article);
      setLoading(false);
    }
    void load();
    return()=>{active=false};
  },[slug]);
  useEffect(()=>{if(article)document.title=articleTitle(article)+" — Cardfolio";},[article]);
  return <main className="shell article-page">
    <nav className="article-breadcrumb" aria-label="Breadcrumb"><Link href="/articles">← All articles</Link></nav>
    {loading?<p className="muted" role="status">Loading article…</p>:error?<p role="alert" className="notice error">{error}</p>:article&&<article>
      <header className="article-heading">
        {article.category&&<p className="eyebrow">{article.category}</p>}
        <h1>{article.title}{article.subtitle&&<em>{article.subtitle}</em>}</h1>
        {article.summary&&<p className="article-lede">{article.summary}</p>}
        {article.byline&&<p className="muted">{article.byline}</p>}
      </header>
      <div className="article-body"><ArticleMarkdown body={article.body}/></div>
    </article>}
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
