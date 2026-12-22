"use client";
import React, { type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { safeArticleUrl, slugify, type ArticleLanguage } from "@/lib/articles";

function plainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plainText).join("");
  if (React.isValidElement<{children?:ReactNode}>(node)) return plainText(node.props.children);
  return "";
}

const legacyAnchors: Record<string,string> = {
  "the-concept":"concept","three-types-of-cards":"cards","1-preparation":"setup","2-the-escape":"escape",
  "resolving-a-battle":"battle","power-bonuses":"bonuses","integration-into-the-house-of-hades":"progression"
};
function idFor(text: string) { const slug = slugify(text.replace(/[*_`]/g,"")) || "section"; return legacyAnchors[slug] ?? slug; }
function headingId(text: string, counts: Record<string,number>) {
  const id = idFor(text); counts[id] = (counts[id] ?? 0)+1; return counts[id] === 1 ? id : id + "-" + counts[id];
}

export default function ArticleMarkdown({ body, toc = true, language = "en" }: {body:string;toc?:boolean;language?:ArticleLanguage}) {
  const counts:Record<string,number> = {};
  const tocCounts:Record<string,number> = {};
  const headings = body.split("\n").filter(line=>/^##\s+\S/.test(line)).map(line=>{
    const title = line.replace(/^##\s+/,"").replace(/[*_`]/g,"");
    return {title,id:headingId(title,tocCounts)};
  });
  return <div className="article-markdown">
    {toc && headings.length >= 3 && <nav className="article-contents" aria-label={language==="fr"?"Sur cette page":"On this page"}><h2>{language==="fr"?"Sommaire":"Contents"}</h2>{headings.map(h=><a key={h.id} href={"#"+h.id}>{h.title}</a>)}</nav>}
    <Markdown remarkPlugins={[remarkGfm]} skipHtml urlTransform={(url,key)=>safeArticleUrl(url,key==="href")??""}
      components={{
        h1:({children})=><h2>{children}</h2>,
        h2:({children})=><h2 id={headingId(plainText(children),counts)}>{children}</h2>,
        h3:({children})=><h3>{children}</h3>,
        a:({href,children})=>href ? <a href={href} {...(href.startsWith("https://")?{target:"_blank",rel:"noopener noreferrer"}:{})}>{children}</a> : <span>{children}</span>,
        img:({src,alt})=>src ? <img src={src} alt={alt??""} loading="lazy"/> : null,
        table:({children})=><div className="article-table-scroll" role="region" aria-label={language==="fr"?"Tableau de l’article":"Article table"} tabIndex={0}><table className="article-markdown-table">{children}</table></div>,
        td:({children})=>{
          const val=plainText(children).trim();
          const color=/^\+[12]$/.test(val)?"affinity-positive":/^[−-][12]$/.test(val)?"affinity-negative":val==="0"?"affinity-neutral":val==="—"?"affinity-na":"";
          return <td className={color}>{children}</td>;
        }
      }}>{body}</Markdown>
  </div>;
}
