"use client";
import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/use-admin-session";
import ArticleMarkdown from "@/components/ArticleMarkdown";
import { articleFields,articlePath,articleTitle,blankArticle,displayArticleDate,safeArticleUrl,slugify,type Article,type ArticleFields,type ArticleStatus } from "@/lib/articles";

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
  const [preview,setPreview]=useState(false);
  const [filter,setFilter]=useState<"all"|ArticleStatus>("all");
  const [search,setSearch]=useState("");
  const bodyRef=useRef<HTMLTextAreaElement>(null);
  const editorRef=useRef<HTMLElement>(null);

  useEffect(()=>{
    let active=true;
    setArticles([]);setEditing(null);setForm(blankArticle());setDirty(false);setMessage(null);setLoadingError("");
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
  function updateTitle(title:string){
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
    setEditing(article);setForm({slug:article.slug,title:article.title,subtitle:article.subtitle,summary:article.summary,category:article.category,byline:article.byline,cover_url:article.cover_url,body:article.body});
    setDirty(false);setPreview(false);setMessage(null);
    editorRef.current?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function insert(before:string,after:string="",placeholder:string=""){
    const input=bodyRef.current;
    const start=input?.selectionStart??form.body.length;
    const end=input?.selectionEnd??start;
    const selection=form.body.slice(start,end)||placeholder;
    update("body",form.body.slice(0,start)+before+selection+after+form.body.slice(end));
    requestAnimationFrame(()=>{bodyRef.current?.focus();bodyRef.current?.setSelectionRange(start+before.length,start+before.length+selection.length);});
  }
  async function save(status:ArticleStatus){
    if(!isAdmin||busy)return;
    const title=form.title.trim(),slug=editing?.slug??form.slug.trim();
    if(!title||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)){setMessage({type:"error",text:"Enter a title and a valid URL slug (lowercase letters, numbers and hyphens)."});return;}
    if(status==="published"&&!form.body.trim()){setMessage({type:"error",text:"Write some article content before publishing."});return;}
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
      setEditing(saved);setForm({slug:saved.slug,title:saved.title,subtitle:saved.subtitle,summary:saved.summary,category:saved.category,byline:saved.byline,cover_url:saved.cover_url,body:saved.body});
      setDirty(false);
      setMessage({type:"success",text:status==="published"?"Article published.":status==="archived"?"Article archived.":"Draft saved."});
    }catch(error){setMessage({type:"error",text:"Could not save article: "+(error instanceof Error?error.message:(error as {message?:string})?.message??"Unknown error")});}
    finally{setBusy(false);}
  }
  const visible=articles.filter(a=>(filter==="all"||a.status===filter)&&articleTitle(a).toLowerCase().includes(search.toLowerCase()));
  return <main className="shell admin article-admin">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/articles" className="adminLink">View articles ↗</Link></nav>
    <p className="eyebrow">PRIVATE WORKSPACE</p><h1>Article administration</h1>
    {sessionLoading?<p role="status" className="muted">Checking your session…</p>:!isAdmin?<section className="panel form"><h2>Administrator access required</h2><p>{session?"Your account does not have administrator access.":"Sign in to manage your articles."}</p><Link className="article-text-link" href="/admin">Go to Cardfolio administration →</Link></section>:<>
      <section className="article-manager panel" aria-labelledby="manage-articles-title">
        <div className="manager-heading"><h2 id="manage-articles-title">Manage articles</h2><button type="button" disabled={busy} onClick={startNew}>+ New article</button></div>
        <div className="article-manager-filters"><label>Search articles<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label><label>Status<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All articles</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label></div>
        {loading?<p className="muted" role="status">Loading articles…</p>:loadingError?<p className="notice error" role="alert">{loadingError}</p>:visible.length===0?<p className="muted">No matching articles.</p>:<ul className="article-manager-list">{visible.map(a=><li key={a.id} className={editing?.id===a.id?"selected":""}><div><strong>{articleTitle(a)}</strong><span className={"article-status "+a.status}>{statusName(a.status)}</span><p className="muted">Updated {displayArticleDate(a.updated_at)} · /articles/{a.slug}</p></div><div className="article-manager-actions">{a.status==="published"&&<Link href={articlePath(a.slug)} className="article-text-link">View ↗</Link>}<button type="button" className="secondary" disabled={busy} onClick={()=>edit(a)}>Edit</button></div></li>)}</ul>}
      </section>
      <section ref={editorRef} className="article-editor panel">
        <div className="manager-heading"><h2>{editing?"Edit article":"New article"}</h2>{editing&&<span className={"article-status "+editing.status}>{statusName(editing.status)}</span>}</div>
        <form className="form" onSubmit={e=>{e.preventDefault();void save(editing?.status??"draft")}}>
          <fieldset disabled={busy} className="article-editor-fields">
            <label>Title<input required maxLength={200} value={form.title} onChange={e=>updateTitle(e.target.value)}/></label>
            <label>Subtitle (optional)<input maxLength={200} value={form.subtitle} onChange={e=>update("subtitle",e.target.value)}/></label>
            <label>URL slug<input required maxLength={100} readOnly={!!editing} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={e=>update("slug",slugify(e.target.value))}/><span className="muted">{editing?"Locked to keep existing links working.":"/articles/"+(form.slug||"your-article")}</span></label>
            <div className="article-editor-pair"><label>Category<input value={form.category} onChange={e=>update("category",e.target.value)} placeholder="e.g. Hades · Game rules"/></label><label>Byline<input value={form.byline} onChange={e=>update("byline",e.target.value)}/></label></div>
            <label>Summary<textarea maxLength={1000} rows={3} value={form.summary} onChange={e=>update("summary",e.target.value)}/></label>
            <label>Cover image URL (optional)<input value={form.cover_url??""} onChange={e=>update("cover_url",e.target.value||null)} placeholder="https://…"/></label>
            {safeArticleUrl(form.cover_url)&&<img className="article-cover-preview" src={safeArticleUrl(form.cover_url)} alt="Article cover preview"/>}
            <div className="article-editor-body">
              <div className="article-editor-tabs"><button type="button" className={!preview?"selected":"secondary"} onClick={()=>setPreview(false)}>Write</button><button type="button" className={preview?"selected":"secondary"} onClick={()=>setPreview(true)}>Preview</button></div>
              {preview?<div className="article-body article-editor-preview"><header className="article-heading"><h1>{form.title||"Untitled article"}{form.subtitle&&<em>{form.subtitle}</em>}</h1>{form.summary&&<p className="article-lede">{form.summary}</p>}</header><ArticleMarkdown body={form.body} toc={false}/></div>:<>
                <div className="article-format-toolbar" aria-label="Article formatting">
                  <button type="button" className="secondary" onClick={()=>insert("\n## ","\n","Heading")}>Heading</button>
                  <button type="button" className="secondary" onClick={()=>insert("**","**","bold text")} aria-label="Bold"><strong>B</strong></button>
                  <button type="button" className="secondary" onClick={()=>insert("*","*","italic text")} aria-label="Italic"><em>I</em></button>
                  <button type="button" className="secondary" onClick={()=>insert("\n- ","","List item")}>List</button>
                  <button type="button" className="secondary" onClick={()=>insert("[","](https://example.com)","link text")}>Link</button>
                  <button type="button" className="secondary" onClick={()=>insert("![","](https://example.com/image.jpg)","Image description")}>Image</button>
                  <button type="button" className="secondary" onClick={()=>insert("\n| Header | Header |\n| --- | --- |\n| Cell | Cell |\n")}>Table</button>
                </div>
                <label>Article content<textarea ref={bodyRef} rows={18} value={form.body} onChange={e=>update("body",e.target.value)} placeholder="Write your article here…"/></label>
                <p className="muted">Supports Markdown headings, formatting, lists, links, images and tables. Use Preview to check the layout.</p>
              </>}
            </div>
          </fieldset>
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
