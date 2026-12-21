"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Game = { id: string; name: string; description: string | null; cover_url: string | null };
type Card = { id: string; game_id: string; name: string; image_url: string | null; status: string | null; description: string | null };

export default function Home() {
  const [games, setGames] = useState<Game[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [gameId, setGameId] = useState("all");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      const [{ data: g, error: gamesError }, { data: c, error: cardsError }] = await Promise.all([
        supabase.from("games").select("*").order("created_at", { ascending: false }),
        supabase.from("cards").select("*").order("created_at", { ascending: false })
      ]);
      if (gamesError || cardsError) setLoadError("Unable to load the collection. Please try refreshing the page.");
      setGames(g ?? []); setCards(c ?? []); setLoading(false);
    }
    load();
  }, []);

  const visible = useMemo(() => cards.filter(c =>
    (gameId === "all" || c.game_id === gameId) &&
    (status === "all" || c.status === status) &&
    c.name.toLowerCase().includes(query.toLowerCase())
  ), [cards, gameId, status, query]);

  return <main className="shell home">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/admin" className="adminLink">Administration ↗</Link></nav>
    <section className="hero home-hero">
      <div className="hero-avatar">
        <img src="/images/axel-avatar.webp" alt="Axel Somsy's illustrated avatar" width={1301} height={2048} fetchPriority="high"/>
      </div>
      <div className="hero-copy">
        <p className="eyebrow">Axel Somsy <strong>· CARD DESIGN PORTFOLIO</strong></p>
        <h1>Card game <em>design</em></h1>
        <p className="intro">A portfolio showcasing cards I’ve created for different projects, both as a fan and as a professional.</p>
        <div className="stats"><div><b>{games.length}</b><span>Games</span></div><div><b>{cards.length}</b><span>Cards</span></div><div><b>{cards.filter(c => c.status === "published").length}</b><span>Published</span></div></div>
      </div>
    </section>
    <section className="collection">
      <div className="sectionHead"><div><p className="eyebrow">COLLECTION</p><h2>Explore the binders</h2></div><span className="muted">{games.length} {games.length === 1 ? "game" : "games"}</span></div>
      <div className="gameRow">
        <button className={gameId === "all" ? "game active" : "game"} onClick={() => setGameId("all")}>All games</button>
        {games.map(g => <button key={g.id} className={gameId === g.id ? "game active" : "game"} onClick={() => setGameId(g.id)}>{g.name}</button>)}
      </div>
      <div className="filters"><input placeholder="Search cards…" value={query} onChange={e => setQuery(e.target.value)}/><select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="published">Published</option><option value="unreleased">Unreleased</option><option value="prototype">Prototype</option></select></div>
      {loading ? <p className="muted">Loading the collection…</p> : loadError ? <p role="alert" className="notice error">{loadError}</p> : visible.length === 0 ? <div className="empty"><span>✧</span><h3>{query || status !== "all" ? "No matching cards" : "No cards yet"}</h3><p>{query || status !== "all" ? "Try changing the search or filters." : "The collection will appear here as cards are added."}</p></div> :
        <div className="grid">{visible.map(c => <Link className="card" href={`/card/${c.id}`} key={c.id}><div className="art">{c.image_url ? <img src={c.image_url} alt={c.name}/> : <span>✦</span>}<small>{c.status ?? "prototype"}</small></div><h3>{c.name}</h3><p>{c.description || "View card details"}</p></Link>)}</div>}
    </section>
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
