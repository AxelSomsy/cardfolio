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

type EnlargedImage = { src: string; alt: string };

function VersionImageViewer({ image, onDismiss }: { image: EnlargedImage; onDismiss: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return <dialog ref={dialogRef} className="version-lightbox" aria-label="Enlarged version image"
    onClose={onDismiss} onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close();
    }}>
    <img src={image.src} alt={image.alt}/>
    <button type="button" className="lightbox-close" aria-label="Close image viewer" autoFocus onClick={() => dialogRef.current?.close()}>×</button>
  </dialog>;
}

function VersionTile({ version, cardName, onZoom }: { version: CardVersion; cardName: string; onZoom: (image: EnlargedImage) => void }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const title = version.version_name || "Version";
  const alt = version.version_name ? `${cardName} — ${version.version_name}` : `${cardName} — previous version`;
  return <li className="version-tile">
    <div className="version-media">
      {version.image_url ? <button type="button" className="version-thumbnail version-zoom-trigger" aria-label={`Enlarge ${alt}`} aria-haspopup="dialog" onClick={() => {
        if (detailsRef.current) detailsRef.current.open = true;
        onZoom({ src: version.image_url!, alt });
      }}><img src={version.image_url} alt={alt} loading="lazy"/></button> :
        <div className="version-thumbnail"><span className="muted">No image added</span></div>}
    </div>
    <details ref={detailsRef}>
      <summary><div className="version-caption"><div><b>{title}</b>{version.version_date && <time dateTime={version.version_date}>{formatCardDate(version.version_date)}</time>}</div><span className="version-toggle" aria-hidden="true"/></div></summary>
      <p className="version-notes">{version.notes?.trim() || "No notes added yet."}</p>
    </details>
  </li>;
}

export default function CardPage() {
  const params = useParams<{id:string}>();
  const [card, setCard] = useState<any>(null);
  const [loadedArt, setLoadedArt] = useState<string | null>(null);
  const [versions, setVersions] = useState<CardVersion[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(true);
  const [versionsError, setVersionsError] = useState("");
  const [enlargedImage, setEnlargedImage] = useState<EnlargedImage | null>(null);
  useEffect(() => {
    let active = true;
    setVersions([]); setVersionsLoading(true); setVersionsError(""); setEnlargedImage(null);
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
      {versionsLoading ? <p className="muted" role="status">Loading version history…</p> : versionsError ? <p className="notice error" role="alert">{versionsError}</p> : versions.length ? <><p className="version-help muted">Click an image to enlarge it, or select its title to show or hide the version notes.</p><ul className="version-gallery">{versions.map(v => <VersionTile key={v.id} version={v} cardName={card.name} onZoom={setEnlargedImage}/>)}</ul></> : <p className="muted">No previous versions documented yet.</p>}
    </section>
    {enlargedImage && <VersionImageViewer image={enlargedImage} onDismiss={() => setEnlargedImage(null)}/>}
  </main>;
}
