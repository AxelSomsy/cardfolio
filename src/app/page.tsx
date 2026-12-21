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

  useEffect(() => {
    async function load() {
      const [{ data: g }, { data: c }] = await Promise.all([
        supabase.from("games").select("*").order("created_at", { ascending: false }),
        supabase.from("cards").select("*").order("created_at", { ascending: false })
      ]);
      setGames(g ?? []); setCards(c ?? []); setLoading(false);
    }
    load();
  }, []);

  const visible = useMemo(() => cards.filter(c =>
    (gameId === "all" || c.game_id === gameId) &&
    (status === "all" || c.status === status) &&
    c.name.toLowerCase().includes(query.toLowerCase())
  ), [cards, gameId, status, query]);

  return <main className="shell">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/admin" className="adminLink">Administration ↗</Link></nav>
    <section className="hero">
      <p className="eyebrow">GAME DESIGN PORTFOLIO</p>
      <h1>Des idées prennent<br/><em>forme en cartes.</em></h1>
      <p className="intro">Un portfolio de créations, d'expérimentations et d'itérations autour du jeu de cartes.</p>
      <div className="stats"><div><b>{games.length}</b><span>Jeux</span></div><div><b>{cards.length}</b><span>Cartes</span></div><div><b>{cards.filter(c => c.status === "published").length}</b><span>Publiées</span></div></div>
    </section>
    <section className="collection">
      <div className="sectionHead"><div><p className="eyebrow">COLLECTION</p><h2>Les classeurs</h2></div><span className="muted">{games.length} jeu(x)</span></div>
      <div className="gameRow">
        <button className={gameId === "all" ? "game active" : "game"} onClick={() => setGameId("all")}>Tous les jeux</button>
        {games.map(g => <button key={g.id} className={gameId === g.id ? "game active" : "game"} onClick={() => setGameId(g.id)}>{g.name}</button>)}
      </div>
      <div className="filters"><input placeholder="Rechercher une carte…" value={query} onChange={e => setQuery(e.target.value)}/><select value={status} onChange={e => setStatus(e.target.value)}><option value="all">Tous les statuts</option><option value="published">Publiée</option><option value="unreleased">Non publiée</option><option value="prototype">Prototype</option></select></div>
      {loading ? <p className="muted">Chargement de la collection…</p> : visible.length === 0 ? <div className="empty"><span>✧</span><h3>La collection attend ses premières cartes</h3><p>Ajoute tes jeux et tes créations depuis l'espace administrateur.</p></div> :
        <div className="grid">{visible.map(c => <Link className="card" href={`/card/${c.id}`} key={c.id}><div className="art">{c.image_url ? <img src={c.image_url} alt={c.name}/> : <span>✦</span>}<small>{c.status ?? "prototype"}</small></div><h3>{c.name}</h3><p>{c.description || "Découvrir la fiche de cette carte"}</p></Link>)}</div>}
    </section>
    <footer>CARDFOLIO <span>— Un portfolio de Game Design</span></footer>
  </main>;
}
