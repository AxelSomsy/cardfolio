"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function Admin() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [games, setGames] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [gameName, setGameName] = useState("");
  const [cardName, setCardName] = useState("");
  const [gameId, setGameId] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("prototype");
  const [image, setImage] = useState<File | null>(null);

  async function refresh() {
    const { data: { session: s } } = await supabase.auth.getSession();
    setSession(s);
    const { data } = await supabase.from("games").select("*").order("name");
    setGames(data ?? []);
    if (!gameId && data?.[0]) setGameId(data[0].id);
  }
  useEffect(() => { refresh(); }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error?.message ?? "Connexion réussie."); await refresh();
  }
  async function addGame(e: React.FormEvent) {
    e.preventDefault(); setMessage("");
    const { error } = await supabase.from("games").insert({ name: gameName });
    setMessage(error?.message ?? "Jeu ajouté."); setGameName(""); await refresh();
  }
  async function addCard(e: React.FormEvent) {
    e.preventDefault(); setMessage("");
    let image_url: string | null = null;
    if (image) {
      const path = `${crypto.randomUUID()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error: uploadError } = await supabase.storage.from("card-images").upload(path, image);
      if (uploadError) { setMessage(uploadError.message); return; }
      image_url = supabase.storage.from("card-images").getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from("cards").insert({ game_id: gameId, name: cardName, description, status, image_url });
    setMessage(error?.message ?? "Carte ajoutée."); setCardName(""); setDescription(""); setImage(null);
  }

  return <main className="shell admin"><nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/">Voir le portfolio ↗</Link></nav>
    <p className="eyebrow">ESPACE PRIVÉ</p><h1>Administration</h1>
    {!session ? <form className="panel form" onSubmit={login}><h2>Connexion</h2><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Mot de passe<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button>Se connecter</button><p className="muted">Crée d'abord ton utilisateur administrateur dans Supabase → Authentication → Users.</p></form> :
    <><p className="muted">Connecté : {session.user.email}</p><button className="secondary" onClick={async()=>{await supabase.auth.signOut();await refresh();}}>Se déconnecter</button>
      <form className="panel form" onSubmit={addGame}><h2>Ajouter un jeu / classeur</h2><label>Nom du jeu<input value={gameName} onChange={e=>setGameName(e.target.value)} required/></label><button>Ajouter le jeu</button></form>
      <form className="panel form" onSubmit={addCard}><h2>Ajouter une carte</h2><label>Classeur<select value={gameId} onChange={e=>setGameId(e.target.value)} required><option value="">Choisir un jeu</option>{games.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><label>Nom de la carte<input value={cardName} onChange={e=>setCardName(e.target.value)} required/></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Statut<select value={status} onChange={e=>setStatus(e.target.value)}><option value="prototype">Prototype</option><option value="unreleased">Non publiée</option><option value="published">Publiée</option></select></label><label>Illustration<input type="file" accept="image/*" onChange={e=>setImage(e.target.files?.[0] ?? null)}/></label><button disabled={!games.length}>Enregistrer la carte</button></form>
    </>}
    {message && <p className="notice">{message}</p>}
  </main>;
}
