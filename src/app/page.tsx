"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import TypedDateField from "@/components/TypedDateField";
import { parseTypedDate } from "@/lib/card-date";
import { filterCollectionCards, getArtistOptions, type CollectionCard } from "@/lib/collection-filters";

type Game = { id: string; name: string; description: string | null; cover_url: string | null };
type Card = CollectionCard;

export default function Home() {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [gameId, setGameId] = useState("all");
  const [bindersExpanded, setBindersExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [artist, setArtist] = useState("all");
  const [fan, setFan] = useState("all");
  const [releasedAfter, setReleasedAfter] = useState("");
  const [releasedBefore, setReleasedBefore] = useState("");
  const [sort, setSort] = useState("recent");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      const [{ data: g, error: gamesError }, { data: c, error: cardsError }] = await Promise.all([
        supabase.from("games").select("*").order("created_at", { ascending: false }),
        supabase.from("cards").select("*").order("created_at", { ascending: false })
      ]);
      if (gamesError || cardsError) setLoadError("Unable to load the collection. Please try refreshing the page.");
      const collection = c ?? [];
      const nonEmptyGameIds = new Set(collection.map(card => card.game_id));
      setGames((g ?? []).filter(game => nonEmptyGameIds.has(game.id)));
      setCards(collection);
      setLoading(false);
    }
    load();
  }, []);

  const artistOptions = useMemo(() => getArtistOptions(cards), [cards]);
  const afterIso = parseTypedDate(releasedAfter) || "";
  const beforeIso = parseTypedDate(releasedBefore) || "";
  const visible = useMemo(() => filterCollectionCards(cards, {
    gameId, query, status, artist, fan, releasedAfter: afterIso, releasedBefore: beforeIso, sort
  }), [cards, gameId, query, status, artist, fan, afterIso, beforeIso, sort]);
  const hasFilters = gameId !== "all" || query.trim() !== "" || status !== "all" || artist !== "all" || fan !== "all" || !!releasedAfter || !!releasedBefore;
  const invalidRange = !!afterIso && !!beforeIso && afterIso >= beforeIso;
  function openRandomCard() {
    if (loading || loadError || !cards.length) return;
    const randomCard = cards[Math.floor(Math.random() * cards.length)];
    router.push(`/card/${randomCard.id}`);
  }
  function clearFilters() {
    setGameId("all"); setQuery(""); setStatus("all"); setArtist("all");
    setFan("all"); setReleasedAfter(""); setReleasedBefore(""); setSort("recent");
  }

  return <main className="shell home">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/admin" className="adminLink">Administration ↗</Link></nav>
    <section className="hero home-hero">
      <div className="hero-avatar">
        <button type="button" className="avatar-portrait" aria-label="Click to see a random card" title="Click to see a random card" disabled={loading || !!loadError || !cards.length} onClick={openRandomCard}>
          <span className="avatar-hint">Click to see a random card</span>
          <img className="avatar-closed" src="/images/axel-avatar.webp" alt="Axel Somsy's illustrated avatar" width={1301} height={2048} fetchPriority="high"/>
          <img className="avatar-open" src="/images/axel-avatar-open.webp" alt="" aria-hidden="true" width={1301} height={2048} loading="eager"/>
        </button>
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
      <div className="gameRow binder-picker">
        <button type="button" className={gameId === "all" ? "game active" : "game"} aria-pressed={gameId === "all"} onClick={() => setGameId("all")}>All games</button>
        {games.length > 0 && <button type="button" className="game binder-toggle" aria-expanded={bindersExpanded} aria-controls="binder-options" aria-label={bindersExpanded ? "Hide binders" : "Show binders"} onClick={() => setBindersExpanded(open => !open)}>{bindersExpanded ? "−" : "+"}</button>}
        <div className="binder-options" id="binder-options" hidden={!bindersExpanded}>
          {games.map(g => <button type="button" key={g.id} className={gameId === g.id ? "game active" : "game"} aria-pressed={gameId === g.id} onClick={() => setGameId(g.id)}>{g.name}</button>)}
        </div>
        {!bindersExpanded && gameId !== "all" && <span className="muted binder-summary">Showing: {games.find(g => g.id === gameId)?.name}</span>}
      </div>
      <div className="collection-filters" aria-label="Filter cards">
        <label className="filter-search">Search cards<input type="search" placeholder="Search by card name…" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option><option value="published">Published</option><option value="unreleased">Unreleased</option><option value="prototype">Prototype</option></select></label>
        <label>Artist<select value={artist} onChange={e => setArtist(e.target.value)}><option value="all">All artists</option><option value="missing">Artist not added yet</option>{artistOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label>Fan card<select value={fan} onChange={e => setFan(e.target.value)}><option value="all">All cards</option><option value="fan">Fan cards only</option><option value="non-fan">Non-fan cards only</option></select></label>
        <TypedDateField label="Released after" value={releasedAfter} onChange={setReleasedAfter}/>
        <TypedDateField label="Released before" value={releasedBefore} onChange={setReleasedBefore}/>
        <label>Sort by<select value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently added</option><option value="release-newest">Release date (newest first)</option><option value="release-oldest">Release date (oldest first)</option><option value="artist">Artist (A–Z)</option><option value="status">Status</option></select></label>
        <button type="button" className="secondary reset-filters" disabled={!hasFilters && sort === "recent"} onClick={clearFilters}>Clear filters</button>
      </div>
      {invalidRange && <p role="alert" className="notice error filter-error">The “released before” date must be later than the “released after” date.</p>}
      {!loading && !loadError && <p className="filter-count muted" aria-live="polite">{visible.length} {visible.length === 1 ? "card" : "cards"}{hasFilters ? " matching filters" : ""}</p>}
      {loading ? <p className="muted">Loading the collection…</p> : loadError ? <p role="alert" className="notice error">{loadError}</p> : visible.length === 0 ? <div className="empty"><span>✧</span><h3>{hasFilters ? "No matching cards" : "No cards yet"}</h3><p>{hasFilters ? "Try changing the search or filters." : "The collection will appear here as cards are added."}</p></div> :
        <div className="grid">{visible.map(c => <Link className="card" href={`/card/${c.id}`} key={c.id}><div className="art">{c.image_url ? <img src={c.image_url} alt={c.name}/> : <span>✦</span>}<small>{c.status ?? "prototype"}</small>{c.is_fan_card && <small className="fan-card-badge">Fan card</small>}</div><h3>{c.name}</h3><p>{c.description || "View card details"}</p></Link>)}</div>}
    </section>
    <footer>CARDFOLIO <span>— A game design portfolio</span></footer>
  </main>;
}
