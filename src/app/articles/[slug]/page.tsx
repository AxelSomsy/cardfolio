"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect,useState } from "react";
import { supabase } from "@/lib/supabase";
import { articleFields,articleTitle,localizedArticle,hasFrench,type ArticleLanguage,type Article } from "@/lib/articles";
import ArticleMarkdown from "@/components/ArticleMarkdown";

export default function PublishedArticlePage() {
  const { slug }=useParams<{slug:string}>();
  const [article,setArticle]=useState<Article|null>(null);
  const [language,setLanguage]=useState<ArticleLanguage>("en");
  useEffect(()=>{
    try { if(localStorage.getItem("cardfolio-article-language")==="fr")setLanguage("fr"); } catch {}
  },[]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    setLoading(true);setError("");setArticle(null);
    async function load(){
      const {data,error}=await supabase.from("article_publications").select(articleFields).eq("slug",slug).eq("status","published").maybeSingle();
      if(!active)return;
      if(error)setError("Unable to load this article. Please try refreshing.");
      else if(!data)setError("This article is not available.");
      else setArticle(data as Article);
      setLoading(false);
    }
    void load();
    return()=>{active=false};
  },[slug]);
  const canReadFrench=!!article?.publish_fr&&hasFrench(article!);
  const canReadEnglish=!!article?.publish_en;
  const activeLanguage=canReadFrench&&(!canReadEnglish||language==="fr")?"fr":"en";
  const content=article?localizedArticle(article,activeLanguage):null;
  useEffect(()=>{if(content)document.title=articleTitle(content)+" — Cardfolio";},[content]);
  function switchLanguage(next:ArticleLanguage){
    setLanguage(next);
    try { localStorage.setItem("cardfolio-article-language",next); } catch {}
  }
  return <main className="shell article-page">
    <div className="article-page-tools">
      <nav className="article-breadcrumb" aria-label={activeLanguage==="fr"?"Fil d’Ariane":"Breadcrumb"}><Link href="/articles">{activeLanguage==="fr"?"← Tous les articles":"← All articles"}</Link></nav>
      {canReadFrench&&canReadEnglish&&<div className="article-language-switch" role="group" aria-label="Article language / Langue de l’article">
        <button type="button" lang="en" aria-pressed={activeLanguage==="en"} onClick={()=>switchLanguage("en")}>English</button>
        <button type="button" lang="fr" aria-pressed={activeLanguage==="fr"} onClick={()=>switchLanguage("fr")}>Français</button>
      </div>}
    </div>
    {loading?<p className="muted" role="status">Loading article…</p>:error?<p role="alert" className="notice error">{error}</p>:article&&content&&<article lang={activeLanguage}>
      <header className="article-heading">
        {content.category&&<p className="eyebrow">{content.category}</p>}
        <h1>{content.title}{content.subtitle&&<em>{content.subtitle}</em>}</h1>
        {content.summary&&<p className="article-lede">{content.summary}</p>}
        {content.byline&&<p className="muted">{content.byline}</p>}
      </header>
      <div className="article-body"><ArticleMarkdown body={content.body} language={activeLanguage}/></div>
    </article>}
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
