"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { supabase } from "@/lib/supabase";
import { articleListFields, articleTitle, localizedArticle, articlePath, safeArticleUrl, type ArticleListItem, type ArticleLanguage } from "@/lib/articles";

export default function ArticlesPage() {
  const [articles,setArticles] = useState<ArticleListItem[]>([]);
  const [language,setLanguage] = useState<ArticleLanguage>("en");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(()=>{
    try { if(localStorage.getItem("cardfolio-article-language")==="fr")setLanguage("fr"); } catch {}
    let active=true;
    async function load(){
      const {data,error}=await supabase.from("article_publications").select(articleListFields).eq("status","published").order("published_at",{ascending:false});
      if(!active)return;
      if(error)setError(error.message);
      else setArticles((data??[]) as ArticleListItem[]);
      setLoading(false);
    }
    void load();
    return()=>{active=false};
  },[]);
  const french=language==="fr";
  function switchLanguage(next:ArticleLanguage) {
    setLanguage(next);
    try { localStorage.setItem("cardfolio-article-language",next); } catch {}
  }
  return <main className="shell articles-page" lang={language}>
    <header className="article-heading article-list-heading">
      <div><p className="eyebrow">{french?"AXEL SOMSY · CONCEPTION DE JEUX":"AXEL SOMSY · GAME DESIGN"}</p><h1>Articles</h1></div>
      <div className="article-language-switch" role="group" aria-label="Article language / Langue des articles">
        <button type="button" lang="en" aria-pressed={!french} onClick={()=>switchLanguage("en")}>English</button>
        <button type="button" lang="fr" aria-pressed={french} onClick={()=>switchLanguage("fr")}>Français</button>
      </div>
    </header>
    {loading?<p className="muted" role="status">{french?"Chargement des articles…":"Loading articles…"}</p>:error?<p role="alert" className="notice error">{french?"Impossible de charger les articles. Veuillez actualiser la page.":"Unable to load articles. Please try refreshing."}</p>:articles.length===0?<p className="muted">{french?"Aucun article publié pour le moment.":"No published articles yet."}</p>:
      <div className="article-list">{articles.map(article=>{
        const cover=safeArticleUrl(article.cover_url);
        const cardLanguage:ArticleLanguage = french
          ? (article.publish_fr?"fr":"en")
          : (article.publish_en?"en":"fr");
        const content=localizedArticle(article,cardLanguage);
        const fallback=language!==cardLanguage;
        return <Link key={article.id} href={articlePath(article.slug)} className={"article-preview"+(!cover?" no-cover":"")}>
          {cover&&<div className="article-preview-art"><img src={cover} alt={content.title} lang={cardLanguage} loading="lazy"/></div>}
          <div className="article-preview-copy"><div lang={cardLanguage}>{content.category&&<p className="eyebrow">{content.category}</p>}<h2>{articleTitle(content)}</h2>{content.summary&&<p>{content.summary}</p>}</div>
            {fallback&&<span className="article-available-language">{french?"Disponible en anglais":"Available in French"}</span>}
            <span className="article-read">{french?"Lire l’article →":"Read article →"}</span>
          </div>
        </Link>;
      })}</div>}
    <footer>CARDFOLIO <span>{french?"— Portfolio de conception de jeux":"— A game design portfolio"}</span></footer>
  </main>;
}
