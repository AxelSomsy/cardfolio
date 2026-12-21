"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function CardPage() {
  const params = useParams<{id:string}>();
  const [card, setCard] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  useEffect(() => {
    async function load() {
      const { data } = await supabase.from("cards").select("*, games(name)").eq("id", params.id).single();
      setCard(data);
      const { data: v } = await supabase.from("card_versions").select("*").eq("card_id", params.id).order("version_date", {ascending:false});
      setVersions(v ?? []);
    }
    if (params.id) load();
  }, [params.id]);
  if (!card) return <main className="shell"><Link href="/">← Retour à la collection</Link><p className="muted">Chargement ou carte introuvable…</p></main>;
  return <main className="shell detail"><nav className="nav"><Link href="/" className="brand">CARDFOLIO<span>✦</span></Link><Link href="/">← Collection</Link></nav>
    <p className="eyebrow">{card.games?.name ?? "CARTE"} · {card.status}</p><h1>{card.name}</h1>
    {card.image_url && <img className="detailArt" src={card.image_url} alt={card.name}/>}
    <section className="detailSection"><h2>Description</h2><p>{card.description || "Aucune description pour le moment."}</p></section>
    <section className="detailSection"><h2>Intention de design</h2><p>{card.design_notes || "À compléter."}</p></section>
    <section className="detailSection"><h2>Processus de création</h2><p>{card.process || "À compléter."}</p></section>
    <section className="detailSection"><h2>Historique des versions</h2>{versions.length ? versions.map(v => <article className="version" key={v.id}><b>{v.version_name || "Version"}</b><span>{v.version_date || ""}</span><p>{v.notes}</p>{v.image_url && <img src={v.image_url} alt="Version de la carte"/>}</article>) : <p className="muted">Aucune version documentée pour le moment.</p>}</section>
  </main>;
}
