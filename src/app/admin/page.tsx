"use client";

import { useEffect, useState, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Game = { id: string; name: string };
type Feedback = { kind: "success" | "error"; text: string };
type Area = "login" | "binder" | "card";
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
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("prototype");
  const [image, setImage] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Area | null>(null);
  const [loginFeedback, setLoginFeedback] = useState<Feedback | null>(null);
  const [binderFeedback, setBinderFeedback] = useState<Feedback | null>(null);
  const [cardFeedback, setCardFeedback] = useState<Feedback | null>(null);
  const isAdmin = session?.user.app_metadata.role === "admin";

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
    if (session?.user.id) void loadGames();
    else { setGames([]); setGameId(""); }
  // Reload the binder list only when the authenticated account changes.
  }, [session?.user.id]);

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
      setGameId(data.id);
      setGameName("");
      setBinderFeedback({ kind: "success", text: 'Binder "' + data.name + '" created! You can now add a card below.' });
    } catch (error) {
      setBinderFeedback({ kind: "error", text: "Could not create binder: " + errorText(error) });
    } finally { setBusy(null); }
  }

  async function addCard(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !isAdmin || !gameId || !cardName.trim()) return;
    setBusy("card"); setCardFeedback(null);
    let path: string | null = null;
    try {
      let image_url: string | null = null;
      if (image) {
        if (!image.type.startsWith("image/")) throw new Error("Please choose an image file.");
        const uploadPath = crypto.randomUUID() + "-" + image.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const { error: uploadError } = await supabase.storage.from("card-images").upload(uploadPath, image);
        if (uploadError) throw uploadError;
        path = uploadPath;
        image_url = supabase.storage.from("card-images").getPublicUrl(uploadPath).data.publicUrl;
      }
      const { error } = await supabase.from("cards").insert({ game_id: gameId, name: cardName.trim(), description, status, image_url });
      if (error) throw error;
      setCardFeedback({ kind: "success", text: 'Card "' + cardName.trim() + '" added to your binder.' });
      setCardName(""); setDescription(""); setImage(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (error) {
      if (path) {
        try { await supabase.storage.from("card-images").remove([path]); }
        catch { /* Preserve the original save error. */ }
      }
      setCardFeedback({ kind: "error", text: "Could not save card: " + errorText(error) });
    } finally { setBusy(null); }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLoginFeedback({ kind: "error", text: errorText(error) });
      return;
    }
    setSession(null); setLoginFeedback(null); setBinderFeedback(null); setCardFeedback(null);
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
        <form className="panel form" onSubmit={addCard}>
          <h2>Add a card</h2>
          <label>Binder<select value={gameId} onChange={e=>setGameId(e.target.value)} required><option value="">Choose a game</option>{games.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          <label>Card name<input value={cardName} onChange={e=>setCardName(e.target.value)} required/></label>
          <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label>
          <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="prototype">Prototype</option><option value="unreleased">Unreleased</option><option value="published">Published</option></select></label>
          <label>Card image<input ref={fileInput} type="file" accept="image/*" onChange={e=>setImage(e.target.files?.[0] ?? null)}/></label>
          {!games.length && <p className="muted">Create a binder before adding a card.</p>}
          <button type="submit" disabled={busy !== null || !gameId || !cardName.trim()}>{busy === "card" ? "Saving card…" : "Save card"}</button>
          <FeedbackMessage feedback={cardFeedback}/>
        </form>
      </>}
    </>}
  </main>;
}
