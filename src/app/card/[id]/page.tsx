"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { formatCardDate } from "@/lib/card-date";
import { versionFields, type CardVersion } from "@/lib/card-version";

function RevealText({ children, ready }: { children: ReactNode; ready: boolean }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    const element = paragraph.current;
    if (!ready || !element || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Leave text that is already on screen (or above it) readable immediately.
    // Wait until the main artwork has loaded to avoid premature reveals caused by layout shifts.
    if (element.getBoundingClientRect().top < window.innerHeight - 32) return;

    setWaiting(true);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting || (entry.rootBounds && entry.boundingClientRect.top < entry.rootBounds.bottom))) {
        setWaiting(false);
        observer.disconnect();
      }
    }, { threshold: 0, rootMargin: "0px 0px -32px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready]);

  return <p ref={paragraph} className={waiting ? "chapter-text chapter-text-waiting" : "chapter-text"}>{children}</p>;
}

export default function CardPage() {
  const params = useParams<{id:string}>();
  const [card, setCard] = useState<any>(null);
  const [loadedArt, setLoadedArt] = useState<string | null>(null);
  const [versions, setVersions] = useState<CardVersion[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(true);
  const [versionsError, setVersionsError] = useState("");
  useEffect(() => {
    let active = true;
    setVersions([]); setVersionsLoading(true); setVersionsError("");
    async function load() {
      const { data } = await supabase.from("cards").select("*, games(name)").eq("id", params.id).single();
      if (!active) return;
      setCard(data);
      const { data: v, error } = await supabase.from("card_versions").select(versionFields).eq("card_id", params.id)
        .order("version_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false });
      if (!active) return;
      if (error) setVersionsError("Could not load version history. Please refresh the page.");
      else setVersions(v ?? []);
      setVersionsLoading(false);
    }
    if (params.id) void load();
    return () => { active = false; };
  }, [params.id]);
  if (!card) return <main className="shell"><Link href="/">← Back to collection</Link><p className="muted">Loading card or card not found…</p></main>;
  const artReady = !card.image_url || loadedArt === card.image_url;
  return <main className="shell detail"><nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/">← Collection</Link></nav>
    <p className="eyebrow">{card.games?.name ?? "CARD"} · {card.status}</p><h1>{card.name}</h1>
    {card.image_url && <img className="detailArt" src={card.image_url} alt={card.name} onLoad={() => setLoadedArt(card.image_url)} onError={() => setLoadedArt(card.image_url)}/>}
    <dl className="card-credit">
      <dt>Artist</dt><dd className="artist-credit-value"><span className={card.artist?.trim() ? "" : "muted"}>{card.artist?.trim() || "The artist hasn't been added yet."}</span>{card.modified_by_chatgpt === true && <span className="chatgpt-artwork-credit">Modified by ChatGPT</span>}</dd>
      <dt>Fan card</dt><dd>{card.is_fan_card === true ? "Yes" : "No"}</dd>
      <dt>Design date</dt><dd className={card.design_date ? "" : "muted"}>{card.design_date ? <time dateTime={card.design_date}>{formatCardDate(card.design_date)}</time> : "Not added yet."}</dd>
      {card.status === "published" && <><dt>Publication date</dt><dd className={card.publication_date ? "" : "muted"}>{card.publication_date ? <time dateTime={card.publication_date}>{formatCardDate(card.publication_date)}</time> : "Not added yet."}</dd></>}
    </dl>
    <section className="detailSection"><h2>Description</h2><RevealText key={card.id + "-description"} ready={artReady}>{card.description || "No description yet."}</RevealText></section>
    <section className="detailSection"><h2>Design intent</h2><RevealText key={card.id + "-design_notes"} ready={artReady}>{card.design_notes || "Not documented yet."}</RevealText></section>
    <section className="detailSection"><h2>Design process</h2><RevealText key={card.id + "-process"} ready={artReady}>{card.process || "Not documented yet."}</RevealText></section>
    <section className="detailSection">
      <h2>Version history</h2>
      {versionsLoading ? <p className="muted" role="status">Loading version history…</p> : versionsError ? <p className="notice error" role="alert">{versionsError}</p> : versions.length ? <><p className="version-help muted">Click an image to view its version notes.</p><ul className="version-gallery">{versions.map(v => <li key={v.id}>
        <details className="version-tile">
          <summary>
            <div className="version-thumbnail">
              {v.image_url ? <img src={v.image_url} alt={v.version_name ? `${card.name} — ${v.version_name}` : `${card.name} — previous version`} loading="lazy"/> : <span className="muted">No image added</span>}
            </div>
            <div className="version-caption"><div><b>{v.version_name || "Version"}</b>{v.version_date && <time dateTime={v.version_date}>{formatCardDate(v.version_date)}</time>}</div><span className="version-toggle" aria-hidden="true"/></div>
          </summary>
          <p className="version-notes">{v.notes?.trim() || "No notes added yet."}</p>
        </details>
      </li>)}</ul></> : <p className="muted">No previous versions documented yet.</p>}
    </section>
  </main>;
}
