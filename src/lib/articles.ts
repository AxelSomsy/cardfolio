export const hadesBinderId = "2af80244-94ca-4e00-b6ef-ac59dc76159c";
export const hadesRulesPath = "/articles/hades-mini-game";
export type ArticleStatus = "draft" | "published" | "archived";
export type ArticleFields = {
  slug: string; title: string; subtitle: string; summary: string; category: string;
  byline: string; cover_url: string | null; body: string;
  title_fr: string; subtitle_fr: string; summary_fr: string; category_fr: string; byline_fr: string; body_fr: string;
  publish_en: boolean; publish_fr: boolean;
};
export type Article = ArticleFields & {
  id: string; status: ArticleStatus; created_at: string; updated_at: string; published_at: string | null;
};
export const articleListFields = "id,slug,title,subtitle,summary,category,byline,cover_url,status,published_at,created_at,updated_at,title_fr,subtitle_fr,summary_fr,category_fr,byline_fr,publish_en,publish_fr";
export const articleFields = "id,slug,title,subtitle,summary,category,byline,cover_url,status,published_at,created_at,updated_at,body,title_fr,subtitle_fr,summary_fr,category_fr,byline_fr,body_fr,publish_en,publish_fr";
export type ArticleListItem = Omit<Article, "body" | "body_fr">;
export const blankArticle = (): ArticleFields => ({
  slug: "", title: "", subtitle: "", summary: "", category: "", byline: "Axel Somsy", cover_url: null, body: "", title_fr: "", subtitle_fr: "", summary_fr: "", category_fr: "", byline_fr: "", body_fr: "", publish_en: true, publish_fr: false
});
export const articleTitle = (article: Pick<ArticleFields,"title"|"subtitle">) => article.subtitle ? article.title + " — " + article.subtitle : article.title;
export const articlePath = (slug: string) => "/articles/" + encodeURIComponent(slug);
export const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,100).replace(/-+$/g,"");
export function safeArticleUrl(value: string | null | undefined, anchors = false): string | undefined {
  if (!value) return undefined;
  const url = value.trim();
  if (/[\u0000-\u001f\\]/.test(url)) return undefined;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (anchors && url.startsWith("#")) return url;
  try { return new URL(url).protocol === "https:" ? url : undefined; } catch { return undefined; }
}
export function displayArticleDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Europe/Paris"}).format(new Date(value));
}

export type ArticleLanguage = "en" | "fr";
export type TranslatableField = "title" | "subtitle" | "summary" | "category" | "byline" | "body";
export function localizedArticle(article: Omit<ArticleFields,"body"|"body_fr"> & Partial<Pick<ArticleFields,"body"|"body_fr">>, language: ArticleLanguage) {
  return language === "fr" ? {
    title: article.title_fr, subtitle: article.subtitle_fr, summary: article.summary_fr,
    category: article.category_fr, byline: article.byline_fr || article.byline, body: article.body_fr ?? ""
  } : {
    title: article.title, subtitle: article.subtitle, summary: article.summary,
    category: article.category, byline: article.byline, body: article.body ?? ""
  };
}
export function hasFrench(article: Pick<ArticleFields,"title_fr"|"body_fr">) {
  return !!article.title_fr?.trim() && !!article.body_fr?.trim();
}
export function editableArticle(article: Article): ArticleFields {
  const {id,status,created_at,updated_at,published_at,...fields}=article;
  return fields;
}
