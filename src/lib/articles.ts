export const hadesBinderId = "2af80244-94ca-4e00-b6ef-ac59dc76159c";
export const hadesRulesPath = "/articles/hades-mini-game";
export type ArticleStatus = "draft" | "published" | "archived";
export type ArticleFields = {
  slug: string; title: string; subtitle: string; summary: string; category: string;
  byline: string; cover_url: string | null; body: string;
};
export type Article = ArticleFields & {
  id: string; status: ArticleStatus; created_at: string; updated_at: string; published_at: string | null;
};
export const articleListFields = "id,slug,title,subtitle,summary,category,byline,cover_url,status,published_at,created_at,updated_at";
export const articleFields = "id,slug,title,subtitle,summary,category,byline,cover_url,status,published_at,created_at,updated_at,body";
export type ArticleListItem = Omit<Article, "body">;
export const blankArticle = (): ArticleFields => ({
  slug: "", title: "", subtitle: "", summary: "", category: "", byline: "Axel Somsy", cover_url: null, body: ""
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
