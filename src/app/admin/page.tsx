"use client";

import { useEffect, useState, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { splitArtistCredits, serializeArtistCredits } from "@/lib/collection-filters";
import { formatCardDate, todayDesignDate, dateInputText, parseTypedDate } from "@/lib/card-date";
import TypedDateField from "@/components/TypedDateField";
import VersionManager from "@/components/VersionManager";
import RichTextEditor from "@/components/RichTextEditor";
import { filterAndSortManagedCards, type ManagedCardSort } from "@/lib/admin-card-sort";
import { paginateCards, pageButtons } from "@/lib/admin-card-pagination";
import { makeDraft, plainText, storedContent, type ContentBlock, type DraftBlock } from "@/lib/rich-text";
import { uploadArtwork, saveContent, cleanupUnreferencedUploads, type FreshUpload } from "@/lib/rich-text-storage";

type Game = { id: string; name: string };
type Card = {
  id: string;
  game_id: string | null;
  name: string;
  description: string | null;
  description_content: ContentBlock[] | null;
  artist: string | null;
  modified_by_chatgpt: boolean;
  is_fan_card: boolean;
  design_date: string | null;
  publication_date: string | null;
  design_notes: string | null;
  design_notes_content: ContentBlock[] | null;
  process: string | null;
  process_content: ContentBlock[] | null;
  status: string | null;
  image_url: string | null;
  created_at: string | null;
};
const cardFields = "id, game_id, name, artist, modified_by_chatgpt, is_fan_card, design_date, publication_date, description, description_content, design_notes, design_notes_content, process, process_content, status, image_url, created_at";
const statusLabel = (value: string | null) => value === "published" ? "Published" : value === "unreleased" ? "Unreleased" : "Prototype";
type Feedback = { kind: "success" | "error"; text: string };
type Area = "login" | "binder" | "card" | "version";
function errorText(error: unknown) {
  const err = error as { message?: string; code?: string };
  const message = err.message || "An unexpected error occurred.";
  if (err.code === "42501" || /row.level security|permission denied/i.test(message)) {
    return "Permission denied by Supabase. Check that the signed-in account has the admin role and that the table privileges in supabase/table-permissions.sql have been applied. (" + message + ")";
  }
  return message;
}
function FeedbackMessage({ feedback }: { feedback: Feedback | null }) {
  if (!feedback) return null;
  return <p className={"notice " + feedback.kind} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>;
}

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [gameName, setGameName] = useState("");
  const [gameId, setGameId] = useState("");
  const [cardName, setCardName] = useState("");
  const [artists, setArtists] = useState<string[]>([""]);
  const [modifiedByChatGPT, setModifiedByChatGPT] = useState(false);
  const [isFanCard, setIsFanCard] = useState(false);
  const [designDate, setDesignDate] = useState<string | null>(null);
  const [publicationDate, setPublicationDate] = useState("");
  const [description, setDescription] = useState<DraftBlock[]>(() => makeDraft());
  const [designNotes, setDesignNotes] = useState<DraftBlock[]>(() => makeDraft());
  const [process, setProcess] = useState<DraftBlock[]>(() => makeDraft());
  const [cards, setCards] = useState<Card[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState<Feedback | null>(null);
  const [cardSearch, setCardSearch] = useState("");
  const [cardFilter, setCardFilter] = useState("all");
  const [cardSort, setCardSort] = useState<ManagedCardSort>("newest");
  const [cardPage, setCardPage] = useState(1);
  const [editing, setEditing] = useState<Card | null>(null);
  const [versionCardId, setVersionCardId] = useState<string | null>(null);
  const versionSectionRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLFormElement>(null);
  const cardNameRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("prototype");
  const [image, setImage] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Area | null>(null);
  const [loginFeedback, setLoginFeedback] = useState<Feedback | null>(null);
  const [binderFeedback, setBinderFeedback] = useState<Feedback | null>(null);
  const [cardFeedback, setCardFeedback] = useState<Feedback | null>(null);
  const isAdmin = session?.user.app_metadata.role === "admin";

  const versionCard = cards.find(card => card.id === versionCardId);
  const visibleCards = filterAndSortManagedCards(cards, games, cardFilter, cardSearch, cardSort);
  const pagination = paginateCards(visibleCards, cardPage);
  useEffect(() => { setCardPage(previous => Math.min(previous, pagination.pageCount)); }, [pagination.pageCount]);

  async function loadCards() {
    setCardsLoading(true); setCardsError(null);
    try {
      const { data, error } = await supabase.from("cards").select(cardFields).order("name");
      if (error) throw error;
      setCards(data ?? []);
    } catch (error) {
      setCardsError({ kind: "error", text: "Could not load cards: " + errorText(error) });
    } finally { setCardsLoading(false); }
  }

  function resetEditor() {
    setEditing(null); setCardName(""); setArtists([""]); setModifiedByChatGPT(false); setIsFanCard(false); setDesignDate(null); setPublicationDate(""); setDescription(makeDraft()); setDesignNotes(makeDraft()); setProcess(makeDraft()); setStatus("prototype"); setImage(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function openVersions(card: Card) {
    if (busy) return;
    setVersionCardId(card.id);
    requestAnimationFrame(() => versionSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function editCard(card: Card) {
    if (busy) return;
    setEditing(card);
    setVersionCardId(card.id);
    setGameId(card.game_id ?? "");
    setCardName(card.name);
    const credits = splitArtistCredits(card.artist);
    setArtists(credits.length ? credits : [""]);
    setModifiedByChatGPT(card.modified_by_chatgpt === true);
    setIsFanCard(card.is_fan_card === true);
    setDesignDate(dateInputText(card.design_date));
    setPublicationDate(dateInputText(card.publication_date));
    setDescription(makeDraft(card.description_content, card.description ?? ""));
    setDesignNotes(makeDraft(card.design_notes_content, card.design_notes ?? ""));
    setProcess(makeDraft(card.process_content, card.process ?? ""));
    setStatus(card.status ?? "prototype");
    setImage(null); setCardFeedback(null);
    if (fileInput.current) fileInput.current.value = "";
    requestAnimationFrame(() => {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      cardNameRef.current?.focus({ preventScroll: true });
    });
  }

  async function loadGames() {
    const { data, error } = await supabase.from("games").select("id, name").order("name");
    if (error) {
      setBinderFeedback({ kind: "error", text: "Could not load binders: " + errorText(error) });
      return;
    }
    const list = data ?? [];
    setGames(list);
    setGameId(current => list.some(game => game.id === current) ? current : list[0]?.id ?? "");
  }

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });
    async function init() {
      try {
        const { data: { session: existing }, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (existing) {
          // A fresh access token includes the current administrator role after a dashboard role change.
          const { data, error: refreshError } = await supabase.auth.refreshSession();
          if (refreshError) throw refreshError;
          if (active) setSession(data.session);
        }
      } catch (error) {
        if (active) setLoginFeedback({ kind: "error", text: errorText(error) });
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (session?.user.id && isAdmin) {
      void loadGames(); void loadCards();
    } else {
      setGames([]); setGameId(""); setCards([]); setVersionCardId(null); resetEditor();
    }
  // Reload the lists only when the authenticated account or admin permissions change.
  }, [session?.user.id, isAdmin]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy("login"); setLoginFeedback(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setSession(data.session); setPassword("");
    } catch (error) {
      setLoginFeedback({ kind: "error", text: errorText(error) });
    } finally { setBusy(null); }
  }

  async function addGame(e: React.FormEvent) {
    e.preventDefault();
    const name = gameName.trim();
    if (!name || busy) return;
    if (!isAdmin) { setBinderFeedback({ kind: "error", text: "Your account does not have the administrator role." }); return; }
    setBusy("binder"); setBinderFeedback(null);
    try {
      const { data, error } = await supabase.from("games").insert({ name }).select("id, name").single();
      if (error) throw error;
      setGames(previous => [...previous.filter(game => game.id !== data.id), data].sort((a, b) => a.name.localeCompare(b.name)));
      if (!editing) setGameId(data.id);
      setGameName("");
      setBinderFeedback({ kind: "success", text: 'Binder "' + data.name + '" created! You can now add a card below.' });
    } catch (error) {
      setBinderFeedback({ kind: "error", text: "Could not create binder: " + errorText(error) });
    } finally { setBusy(null); }
  }

  async function saveCard(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !isAdmin || !gameId || !cardName.trim()) return;
    const designIso = parseTypedDate(designDate ?? "");
    const publicationIso = parseTypedDate(publicationDate);
    if (designIso === null || publicationIso === null) {
      setCardFeedback({ kind: "error", text: "Enter valid dates in DD/MM/YYYY format." });
      return;
    }
    setBusy("card"); setCardFeedback(null);
    const uploads: FreshUpload[] = [];
    const cardId = editing?.id ?? crypto.randomUUID();
    try {
      let image_url: string | null = editing?.image_url ?? null;
      if (image) {
        if (!image.type.startsWith("image/")) throw new Error("Please choose an image file.");
        const uploadPath = crypto.randomUUID() + "-" + image.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        image_url = await uploadArtwork(image, uploadPath, uploads);
      }
      const prefix = "notes/cards/" + cardId;
      const descriptionBlocks = await saveContent(description, prefix + "/description", uploads);
      const noteBlocks = await saveContent(designNotes, prefix + "/design-notes", uploads);
      const processBlocks = await saveContent(process, prefix + "/design-process", uploads);
      const values = {
        game_id: gameId, name: cardName.trim(), artist: serializeArtistCredits(artists), modified_by_chatgpt: modifiedByChatGPT, is_fan_card: isFanCard, ...(editing || designIso ? { design_date: designIso || null } : {}), publication_date: publicationIso || null, description: plainText(descriptionBlocks), description_content: storedContent(descriptionBlocks), design_notes: plainText(noteBlocks), design_notes_content: storedContent(noteBlocks), process: plainText(processBlocks), process_content: storedContent(processBlocks), status, image_url
      };
      const request = editing
        ? supabase.from("cards").update(values).eq("id", editing.id)
        : supabase.from("cards").insert({ id: cardId, ...values });
      const { data, error } = await request.select(cardFields).single();
      if (error) throw error;
      // Do not delete the previous image: earlier iterations may still reference it.
      setCards(previous => [...previous.filter(card => card.id !== data.id), data].sort((a, b) => a.name.localeCompare(b.name)));
      setCardFeedback({ kind: "success", text: 'Card "' + data.name + (editing ? '" updated.' : '" added to your binder.') });
      setVersionCardId(data.id);
      resetEditor();
    } catch (error) {
      await cleanupUnreferencedUploads(uploads, async () => supabase.from("cards")
        .select("image_url, description_content, design_notes_content, process_content").eq("id", cardId).maybeSingle());
      setCardFeedback({ kind: "error", text: "Could not save card: " + errorText(error) });
    } finally { setBusy(null); }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLoginFeedback({ kind: "error", text: errorText(error) });
      return;
    }
    setSession(null); setLoginFeedback(null); setBinderFeedback(null); setCardFeedback(null); setCards([]); setVersionCardId(null); resetEditor();
  }

  return <main className="shell admin">
    <nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/">View portfolio ↗</Link></nav>
    <p className="eyebrow">PRIVATE WORKSPACE</p><h1>Administration</h1>
    {loading ? <p className="muted" role="status">Checking your session…</p> : !session ?
      <form className="panel form" onSubmit={login}>
        <h2>Sign in</h2>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
        <button type="submit" disabled={busy !== null}>{busy === "login" ? "Signing in…" : "Sign in"}</button>
        <FeedbackMessage feedback={loginFeedback}/>
      </form> : <>
      <div className="session-info"><p className="muted">Signed in as {session.user.email}</p><button type="button" className="secondary" disabled={busy !== null} onClick={logout}>Sign out</button></div>
      <FeedbackMessage feedback={loginFeedback}/>
      {!isAdmin ? <section className="panel form"><h2>Administrator access required</h2><p className="notice error" role="alert">Your account is signed in, but it does not have the administrator role. Check your account permissions in Supabase, then sign out and sign in again.</p></section> : <>
        <form className="panel form" onSubmit={addGame}>
          <h2>Create a binder</h2>
          <label>Game name<input value={gameName} onChange={e=>setGameName(e.target.value)} placeholder="e.g. Eredan Arena" required/></label>
          <button type="submit" disabled={busy !== null || !gameName.trim()}>{busy === "binder" ? "Creating binder…" : "Add a game"}</button>
          <FeedbackMessage feedback={binderFeedback}/>
        </form>
        {games.length > 0 && <section className="panel form"><h2>Your binders</h2><ul className="binders-list">{games.map(game=><li key={game.id}>{game.name}</li>)}</ul></section>}
        <section className="panel form card-management" aria-labelledby="manage-cards-title">
          <div className="manager-heading"><h2 id="manage-cards-title">Manage cards</h2><span className="muted">{visibleCards.length === cards.length ? `${cards.length} ${cards.length === 1 ? "card" : "cards"}` : `${visibleCards.length} of ${cards.length} cards`}</span></div>
          <div className="manager-filters">
            <label>Search cards<input type="search" value={cardSearch} onChange={e=>{setCardSearch(e.target.value); setCardPage(1);}} placeholder="Card name…"/></label>
            <label>Game<select value={cardFilter} onChange={e=>{setCardFilter(e.target.value); setCardPage(1);}}><option value="all">All games</option>{games.map(game=><option key={game.id} value={game.id}>{game.name}</option>)}</select></label>
            <label>Sort by<select value={cardSort} onChange={e=>{setCardSort(e.target.value as ManagedCardSort); setCardPage(1);}}><option value="newest">Date added (newest first)</option><option value="oldest">Date added (oldest first)</option><option value="game-newest">Game (A–Z), newest first</option><option value="game-oldest">Game (A–Z), oldest first</option><option value="name">Card name (A–Z)</option></select></label>
          </div>
          <FeedbackMessage feedback={cardsError}/>
          {cardsLoading ? <p className="muted" role="status">Loading cards…</p> : visibleCards.length === 0 ? <p className="muted">{cards.length ? "No cards match your search." : "Your cards will appear here once they are added."}</p> :
          <><ul className="manage-card-list">{pagination.items.map(card=><li key={card.id} className={editing?.id === card.id ? "selected" : ""}>
            <Link href={"/card/" + card.id} className="manage-card-thumb" aria-label={"View " + card.name}>
              {card.image_url ? <img src={card.image_url} alt={card.name}/> : <span aria-hidden="true">✦</span>}
            </Link>
            <div className="manage-card-text"><Link href={"/card/" + card.id}>{card.name}</Link><span className="muted">{games.find(game=>game.id===card.game_id)?.name ?? "No binder"} · {statusLabel(card.status)}{card.is_fan_card ? " · Fan card" : ""}</span>{card.created_at && <span className="muted">Added: {formatCardDate(todayDesignDate(new Date(card.created_at)))}</span>}{card.design_date && <span className="muted">Designed: {formatCardDate(card.design_date)}</span>}{card.publication_date && <span className="muted">Publication date: {formatCardDate(card.publication_date)}</span>}</div>
            <div className="manage-card-actions"><button type="button" className="secondary edit-action" disabled={busy !== null} onClick={()=>editCard(card)}>{editing?.id === card.id ? "Editing" : "Edit"}</button><button type="button" className="secondary edit-action" disabled={busy !== null} onClick={()=>openVersions(card)}>Versions</button></div>
          </li>)}</ul>
          {pagination.pageCount > 1 && <div className="manager-pagination">
            <p className="muted" aria-live="polite">Showing {pagination.from}–{pagination.to} of {visibleCards.length} cards</p>
            <nav className="manager-pagination-controls" aria-label="Card management pages">
              <button type="button" className="secondary pagination-direction" disabled={pagination.page <= 1} onClick={() => setCardPage(pagination.page - 1)}>‹ Previous</button>
              {pageButtons(pagination.page, pagination.pageCount).map((item, index) => item === "ellipsis"
                ? <span className="pagination-ellipsis" key={"gap-" + index} aria-hidden="true">…</span>
                : <button type="button" key={item} className={pagination.page === item ? "pagination-number current-page" : "secondary pagination-number"} aria-label={"Page " + item} aria-current={pagination.page === item ? "page" : undefined} onClick={() => setCardPage(item)}>{item}</button>)}
              <button type="button" className="secondary pagination-direction" disabled={pagination.page >= pagination.pageCount} onClick={() => setCardPage(pagination.page + 1)}>Next ›</button>
            </nav>
          </div>}
          </>}
        </section>
        <form className="panel form card-editor" ref={editorRef} onSubmit={saveCard}>
          <div className="manager-heading"><h2>{editing ? "Edit card" : "Add a card"}</h2>{editing && <button type="button" className="secondary" disabled={busy !== null} onClick={()=>{resetEditor(); setCardFeedback(null);}}>Cancel edit</button>}</div>
          {editing && <p className="muted">Editing {editing.name}. Saving updates the existing card and keeps its public link.</p>}
          <label>Binder<select value={gameId} onChange={e=>setGameId(e.target.value)} required><option value="">Choose a game</option>{games.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          <label>Card name<input ref={cardNameRef} value={cardName} onChange={e=>setCardName(e.target.value)} required/></label>
          <div className="artist-credit-editor">
            <div className="artist-credit-list">
              {artists.map((name, index) => <div className="artist-credit-row" key={index}>
                <label>{index === 0 ? "Artist (optional)" : "Artist " + (index + 1)}
                  <input value={name} onChange={e=>setArtists(current => current.map((credit, i) => i === index ? e.target.value : credit))} placeholder="Artist name" disabled={busy !== null}/>
                </label>
                {artists.length > 1 && <button type="button" className="secondary remove-artist" aria-label={"Remove artist " + (index + 1)} disabled={busy !== null} onClick={() => setArtists(current => current.filter((_, i) => i !== index))}>×</button>}
              </div>)}
              <button type="button" className="secondary add-artist" disabled={busy !== null} onClick={() => setArtists(current => [...current, ""])}>+ Add artist</button>
            </div>
            <label className="fan-card-check chatgpt-credit-check"><input type="checkbox" checked={modifiedByChatGPT} onChange={e=>setModifiedByChatGPT(e.target.checked)}/>Modified by ChatGPT</label>
          </div>
          <RichTextEditor key={"description-" + (editing?.id ?? "new")} label="Description" value={description} onChange={setDescription} disabled={busy !== null}/>
          <RichTextEditor key={"design-notes-" + (editing?.id ?? "new")} label="Design notes" value={designNotes} onChange={setDesignNotes} disabled={busy !== null}/>
          <RichTextEditor key={"process-" + (editing?.id ?? "new")} label="Design process" value={process} onChange={setProcess} disabled={busy !== null}/>
          <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="prototype">Prototype</option><option value="unreleased">Unreleased</option><option value="published">Published</option></select></label>
          <label className="fan-card-check"><input type="checkbox" checked={isFanCard} onChange={e=>setIsFanCard(e.target.checked)}/>This is a fan card</label>
          <div className="editor-dates">
            <TypedDateField key={"design-" + (editing?.id ?? "new")} label={editing ? "Design date (optional)" : "Design date (defaults to today)"} value={designDate ?? (editing ? "" : dateInputText(todayDesignDate()))} onChange={setDesignDate} disabled={busy !== null}/>
            <TypedDateField key={"publication-" + (editing?.id ?? "new")} label="Publication date (optional)" value={publicationDate} onChange={setPublicationDate} disabled={busy !== null}/>
          </div>
          {editing?.image_url && <div className="editor-image"><img src={editing.image_url} alt={"Current image of " + editing.name}/><span className="muted">Current image. Choose a replacement only if you want to change it.</span></div>}
          <label>{editing ? "Replace card image (optional)" : "Card image"}<input ref={fileInput} type="file" accept="image/*" onChange={e=>setImage(e.target.files?.[0] ?? null)}/></label>
          {!games.length && <p className="muted">Create a binder before adding a card.</p>}
          <button type="submit" disabled={busy !== null || !gameId || !cardName.trim()}>{busy === "card" ? "Saving card…" : editing ? "Save changes" : "Add card"}</button>
          <FeedbackMessage feedback={cardFeedback}/>
        </form>
        {versionCard && <div ref={versionSectionRef} className="version-manager-anchor"><VersionManager key={versionCard.id} card={versionCard} busy={busy !== null} onSavingChange={saving => setBusy(saving ? "version" : null)}/></div>}
      </>}
    </>}
  </main>;
}
