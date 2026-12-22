"use client";
import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/use-admin-session";
import ArticleMarkdown from "@/components/ArticleMarkdown";
import { articleFields,articlePath,articleTitle,blankArticle,editableArticle,localizedArticle,hasFrench,displayArticleDate,safeArticleUrl,slugify,type Article,type ArticleFields,type ArticleStatus,type ArticleLanguage,type TranslatableField } from "@/lib/articles";

type Message = {type:"success"|"error";text:string};
const statusName=(s:ArticleStatus)=>s==="published"?"Published":s==="archived"?"Archived":"Draft";

export default function ArticleAdminPage() {
  const { loading:sessionLoading,isAdmin,session }=useAdminSession();
  const [articles,setArticles]=useState<Article[]>([]);
  const [loading,setLoading]=useState(false);
  const [loadingError,setLoadingError]=useState("");
  const [message,setMessage]=useState<Message|null>(null);
  const [editing,setEditing]=useState<Article|null>(null);
  const [form,setForm]=useState<ArticleFields>(blankArticle);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [language,setLanguage]=useState<ArticleLanguage>("en");
  const content=localizedArticle(form,language);
  const [preview,setPreview]=useState(false);
  const [filter,setFilter]=useState<"all"|ArticleStatus>("all");
  const [search,setSearch]=useState("");
  const bodyRef=useRef<HTMLTextAreaElement>(null);
  const editorRef=useRef<HTMLElement>(null);

  useEffect(()=>{
    let active=true;
    setArticles([]);setEditing(null);setForm(blankArticle());setLanguage("en");setDirty(false);setMessage(null);setLoadingError("");
    if(!isAdmin){setLoading(false);return;}
    setLoading(true);
    async function load(){
      const {data,error}=await supabase.from("articles").select(articleFields).order("updated_at",{ascending:false});
      if(!active)return;
      if(error)setLoadingError("Could not load articles: "+error.message);
      else setArticles((data??[]) as Article[]);
      setLoading(false);
    }
    void load();
    return()=>{active=false};
  },[isAdmin,session?.user.id]);

  function update<K extends keyof ArticleFields>(key:K,value:ArticleFields[K]) {
    setForm(previous=>({...previous,[key]:value}));
    setDirty(true);setMessage(null);
  }
  function updateLocalized(key:TranslatableField,value:string){
    const field=language==="fr"?`${key}_fr` as const:key;
    update(field,value);
  }
  function updateTitle(title:string){
    if(language==="fr"){update("title_fr",title);return;}
    setForm(previous=>({...previous,title,slug:!editing && (!previous.slug||previous.slug===slugify(previous.title))?slugify(title):previous.slug}));
    setDirty(true);setMessage(null);
  }
  function mayLeave(){return !dirty || window.confirm("Discard your unsaved changes?");}
  function startNew(){
    if(!mayLeave())return;
    setEditing(null);setForm(blankArticle());setDirty(false);setPreview(false);setMessage(null);
    editorRef.current?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function edit(article:Article){
    if(!mayLeave())return;
    setEditing(article);setForm(editableArticle(article));setLanguage("en");
    setDirty(false);setPreview(false);setMessage(null);
    editorRef.current?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function insert(before:string,after:string="",placeholder:string=""){
    const input=bodyRef.current;
    const start=input?.selectionStart??content.body.length;
    const end=input?.selectionEnd??start;
    const selection=content.body.slice(start,end)||placeholder;
    updateLocalized("body",content.body.slice(0,start)+before+selection+after+content.body.slice(end));
    requestAnimationFrame(()=>{bodyRef.current?.focus();bodyRef.current?.setSelectionRange(start+before.length,start+before.length+selection.length);});
  }
  async function save(status:ArticleStatus){
    if(!isAdmin||busy)return;
    const title=form.title.trim(),slug=editing?.slug??form.slug.trim();
    if(!title||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)){setMessage({type:"error",text:"Enter a title and a valid URL slug (lowercase letters, numbers and hyphens)."});return;}
    if(status==="published"){
      if(!form.publish_en&&!form.publish_fr){setMessage({type:"error",text:"Select at least one public language."});return;}
      if(form.publish_en&&!form.body.trim()){setMessage({type:"error",text:"Write English article content before publishing English."});return;}
      if(form.publish_fr&&!hasFrench(form)){setMessage({type:"error",text:"Complete the French title and content before publishing French."});return;}
    }
    const cover=form.cover_url?.trim()||null;
    if(cover&&!safeArticleUrl(cover)){setMessage({type:"error",text:"The cover must be an HTTPS image URL or a path on Cardfolio."});return;}
    if(editing?.status==="published"&&status!=="published"&&!window.confirm("Remove this article from the public site? Existing links will stop opening it until it is published again."))return;
    setBusy(true);setMessage(null);
    try{
      const payload={...form,slug,title,subtitle:form.subtitle.trim(),summary:form.summary.trim(),category:form.category.trim(),byline:form.byline.trim(),cover_url:cover,status,updated_at:new Date().toISOString(),published_at:status==="published"?(editing?.published_at??new Date().toISOString()):editing?.published_at??null};
      const response=editing
        ? await supabase.from("articles").update(payload).eq("id",editing.id).eq("updated_at",editing.updated_at).select(articleFields).maybeSingle()
        : await supabase.from("articles").insert(payload).select(articleFields).single();
      if(response.error)throw response.error;
      if(!response.data)throw new Error("This article changed elsewhere. Refresh and reopen it before saving.");
      const saved=response.data as Article;
      setArticles(previous=>[saved,...previous.filter(a=>a.id!==saved.id)]);
      setEditing(saved);setForm(editableArticle(saved));
      setDirty(false);
      setMessage({type:"success",text:status==="published"?"Article published.":status==="archived"?"Article archived.":"Draft saved."});
    }catch(error){setMessage({type:"error",text:"Could not save article: "+(error instanceof Error?error.message:(error as {message?:string})?.message??"Unknown error")});}
    finally{setBusy(false);}
  }
  const visible=articles.filter(a=>(filter==="all"||a.status===filter)&&(articleTitle(a)+" "+a.title_fr+" "+a.subtitle_fr).toLowerCase().includes(search.toLowerCase()));
  return <main className="shell admin article-admin">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/articles" className="adminLink">View articles ↗</Link></nav>
    <p className="eyebrow">PRIVATE WORKSPACE</p><h1>Article administration</h1>
    {sessionLoading?<p role="status" className="muted">Checking your session…</p>:!isAdmin?<section className="panel form"><h2>Administrator access required</h2><p>{session?"Your account does not have administrator access.":"Sign in to manage your articles."}</p><Link className="article-text-link" href="/admin">Go to Cardfolio administration →</Link></section>:<>
      <section className="article-manager panel" aria-labelledby="manage-articles-title">
        <div className="manager-heading"><h2 id="manage-articles-title">Manage articles</h2><button type="button" disabled={busy} onClick={startNew}>+ New article</button></div>
        <div className="article-manager-filters"><label>Search articles<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Status<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All articles</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label></div>
        {loading?<p className="muted" role="status">Loading articles…</p>:loadingError?<p className="notice error" role="alert">{loadingError}</p>:visible.length===0?<p className="muted">No matching articles.</p>:<ul className="article-manager-list">{visible.map(a=><li key={a.id} className={editing?.id===a.id?"selected":""}><div><strong>{articleTitle(a)}</strong><span className={"article-status "+a.status}>{statusName(a.status)}</span>{a.status==="published"&&<span className="article-status">{[a.publish_en?"EN":null,a.publish_fr?"FR":null].filter(Boolean).join(" / ")} public</span>}{hasFrench(a)&&a.status!=="published"&&<span className="article-status">EN / FR</span>}<p className="muted">Updated {displayArticleDate(a.updated_at)} · /articles/{a.slug}</p></div><div className="article-manager-actions">{a.status==="published"&&<Link href={articlePath(a.slug)} className="article-text-link">View ↗</Link>}<button type="button" className="secondary" disabled={busy} onClick={()=>edit(a)}>Edit</button></div></li>)}</ul>}
      </section>
      <section ref={editorRef} className="article-editor panel">
        <div className="manager-heading"><h2>{editing?"Edit article":"New article"}</h2>{editing&&<span className={"article-status "+editing.status}>{statusName(editing.status)}</span>}</div>
        <form className="form" onSubmit={e=>{e.preventDefault();void save(editing?.status??"draft")}}>
          <fieldset disabled={busy} className="article-editor-fields">
            <div className="article-editor-language-row"><div className="article-language-switch" role="group" aria-label="Editing language"><button type="button" aria-pressed={language==="en"} onClick={()=>setLanguage("en")}>English</button><button type="button" aria-pressed={language==="fr"} onClick={()=>setLanguage("fr")}>Français</button></div><p className="muted">{language==="en"?"English title is required for article management.":"Write or preview the French translation."} URL and cover are shared.</p></div>
            <label>{language==="fr"?"Titre":"Title"}<input required={language==="en"} maxLength={200} value={content.title} onChange={e=>updateTitle(e.target.value)}/></label>
            <label>Subtitle (optional)<input maxLength={200} value={language==="fr"?form.subtitle_fr:form.subtitle} onChange={e=>updateLocalized("subtitle",e.target.value)}/></label>
            <label>URL slug<input required maxLength={100} readOnly={!!editing} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={e=>update("slug",slugify(e.target.value))}/><span className="muted">{editing?"Locked to keep existing links working.":"/articles/"+(form.slug||"your-article")}</span></label>
            <div className="article-editor-pair"><label>Category<input value={language==="fr"?form.category_fr:form.category} onChange={e=>updateLocalized("category",e.target.value)} placeholder="e.g. Hades · Game rules"/></label><label>Byline<input value={language==="fr"?form.byline_fr:form.byline} onChange={e=>updateLocalized("byline",e.target.value)}/></label></div>
            <label>Summary<textarea maxLength={1000} rows={3} value={language==="fr"?form.summary_fr:form.summary} onChange={e=>updateLocalized("summary",e.target.value)}/></label>
            <label>Cover image URL (optional)<input value={form.cover_url??""} onChange={e=>update("cover_url",e.target.value||null)} placeholder="https://…"/></label>
            {safeArticleUrl(form.cover_url)&&<img className="article-cover-preview" src={safeArticleUrl(form.cover_url)} alt="Article cover preview"/>}
            <div className="article-editor-body">
              <div className="article-editor-tabs"><button type="button" className={!preview?"selected":"secondary"} onClick={()=>setPreview(false)}>Write</button><button type="button" className={preview?"selected":"secondary"} onClick={()=>setPreview(true)}>Preview</button></div>
              {preview?<div className="article-body article-editor-preview"><header className="article-heading"><h1>{content.title||"Untitled article"}{content.subtitle&&<em>{content.subtitle}</em>}</h1>{content.summary&&<p className="article-lede">{content.summary}</p>}</header><ArticleMarkdown body={content.body} toc={false} language={language}/></div>:<>
                <div className="article-format-toolbar" aria-label="Article formatting">
                  <button type="button" className="secondary" onClick={()=>insert("\n## ","\n","Heading")}>Heading</button>
                  <button type="button" className="secondary" onClick={()=>insert("**","**","bold text")} aria-label="Bold"><strong>B</strong></button>
                  <button type="button" className="secondary" onClick={()=>insert("*","*","italic text")} aria-label="Italic"><em>I</em></button>
                  <button type="button" className="secondary" onClick={()=>insert("\n- ","","List item")}>List</button>
                  <button type="button" className="secondary" onClick={()=>insert("[","](https://example.com)","link text")}>Link</button>
                  <button type="button" className="secondary" onClick={()=>insert("![","](https://example.com/image.jpg)","Image description")}>Image</button>
                  <button type="button" className="secondary" onClick={()=>insert("\n| Header | Header |\n| --- | --- |\n| Cell | Cell |\n")}>Table</button>
                </div>
                <label>Article content<textarea ref={bodyRef} rows={18} value={language==="fr"?form.body_fr:form.body} onChange={e=>updateLocalized("body",e.target.value)} placeholder="Write your article here…"/></label>
                <p className="muted">Supports Markdown headings, formatting, lists, links, images and tables. Use Preview to check the layout.</p>
              </>}
            </div>
          </fieldset>
          <div className="article-public-language-settings">
            <strong>Public languages</strong>
            <div className="article-language-options">
              <label><input type="checkbox" checked={form.publish_en} disabled={busy} onChange={e=>update("publish_en",e.target.checked)}/> English</label>
              <label><input type="checkbox" checked={form.publish_fr} disabled={busy} onChange={e=>update("publish_fr",e.target.checked)}/> Français</label>
            </div>
            <p className="muted">Selected languages go live when you publish or save published changes. Unselected translations remain private previews.</p>
          </div>
          <div className="article-save-actions">
            <button type="submit" disabled={busy}>{busy?"Saving…":editing?.status==="published"?"Save published changes":editing?.status==="archived"?"Save archived article":"Save draft"}</button>
            {editing?.status!=="published"&&<button type="button" className="secondary" disabled={busy} onClick={()=>void save("published")}>Publish</button>}
            {editing?.status==="published"&&<button type="button" className="secondary" disabled={busy} onClick={()=>void save("draft")}>Unpublish</button>}
            {editing&&editing.status!=="archived"&&<button type="button" className="secondary" disabled={busy} onClick={()=>void save("archived")}>Archive</button>}
            {editing?.status==="archived"&&<button type="button" className="secondary" disabled={busy} onClick={()=>void save("draft")}>Restore draft</button>}
          </div>
          {dirty&&<p className="muted">Unsaved changes</p>}
          {message&&<p className={"notice "+message.type} role={message.type==="error"?"alert":"status"}>{message.text}</p>}
          {editing?.status==="published"&&<Link href={articlePath(editing.slug)} className="article-text-link">View published article →</Link>}
        </form>
      </section>
    </>}
  </main>;
}
