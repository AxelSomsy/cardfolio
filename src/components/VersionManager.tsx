"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { formatCardDate, dateInputText, parseTypedDate } from "@/lib/card-date";
import TypedDateField from "@/components/TypedDateField";
import { versionFields, type CardVersion } from "@/lib/card-version";
import RichTextEditor from "@/components/RichTextEditor";
import { makeDraft, plainText, storedContent, type DraftBlock } from "@/lib/rich-text";
import { uploadArtwork, saveContent, cleanupUnreferencedUploads, type FreshUpload } from "@/lib/rich-text-storage";

type Feedback = { kind: "success" | "error"; text: string };
type Props = {
  card: { id: string; name: string };
  busy: boolean;
  onSavingChange: (saving: boolean) => void;
};

function errorText(error: unknown) {
  return (error as { message?: string })?.message || "An unexpected error occurred.";
}

export default function VersionManager({ card, busy, onSavingChange }: Props) {
  const [versions, setVersions] = useState<CardVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [editing, setEditing] = useState<CardVersion | null>(null);
  const [versionName, setVersionName] = useState("");
  const [versionDate, setVersionDate] = useState("");
  const [notes, setNotes] = useState<DraftBlock[]>(() => makeDraft());
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const disabled = busy || saving;

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("card_versions").select(versionFields)
        .eq("card_id", card.id).order("version_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) setLoadError("Could not load versions: " + errorText(error));
      else setVersions(data ?? []);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [card.id]);

  function resetEditor() {
    setEditing(null); setVersionName(""); setVersionDate(""); setNotes(makeDraft()); setImage(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function editVersion(version: CardVersion) {
    if (disabled) return;
    setEditing(version); setVersionName(version.version_name ?? ""); setVersionDate(dateInputText(version.version_date));
    setNotes(makeDraft(version.notes_content, version.notes ?? "")); setImage(null); setFeedback(null);
    if (inputRef.current) inputRef.current.value = "";
    requestAnimationFrame(() => { formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); nameRef.current?.focus({ preventScroll: true }); });
  }

  async function deleteVersion(version: CardVersion) {
    if (disabled) return;
    if (!window.confirm('Permanently delete "' + (version.version_name || "Previous version") + '"? The main card will not be deleted.')) return;
    setSaving(true); onSavingChange(true); setFeedback(null);
    try {
      const { error } = await supabase.from("card_versions").delete()
        .eq("id", version.id).eq("card_id", card.id).select("id").single();
      if (error) throw error;
      setVersions(previous => previous.filter(v => v.id !== version.id));
      if (editing?.id === version.id) resetEditor();
      setFeedback({ kind: "success", text: "Version deleted." });
    } catch (error) {
      setFeedback({ kind: "error", text: "Could not delete version: " + errorText(error) });
    } finally { setSaving(false); onSavingChange(false); }
  }

  async function saveVersion(e: React.FormEvent) {
    e.preventDefault();
    if (disabled || (!image && !editing?.image_url)) return;
    const dateIso = parseTypedDate(versionDate);
    if (dateIso === null) { setFeedback({ kind: "error", text: "Enter a valid version date (DD/MM/YYYY)." }); return; }
    if (image && !image.type.startsWith("image/")) {
      setFeedback({ kind: "error", text: "Please choose an image file." });
      return;
    }
    setSaving(true); onSavingChange(true); setFeedback(null);
    const uploads: FreshUpload[] = [];
    // Keep an explicit ID so we can check whether an uncertain insert was saved.
    const versionId = editing?.id ?? crypto.randomUUID();
    try {
      let imageUrl = editing?.image_url ?? null;
      if (image) {
        const path = "versions/" + card.id + "/" + crypto.randomUUID() + "-" + image.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        imageUrl = await uploadArtwork(image, path, uploads);
      }
      const noteBlocks = await saveContent(notes, "notes/versions/" + versionId, uploads);
      const values = { version_name: versionName.trim() || null, version_date: dateIso || null, notes: plainText(noteBlocks) || null, notes_content: storedContent(noteBlocks), image_url: imageUrl };
      const request = editing
        ? supabase.from("card_versions").update(values).eq("id", versionId).eq("card_id", card.id)
        : supabase.from("card_versions").insert({ id: versionId, card_id: card.id, ...values });
      const { data, error } = await request.select(versionFields).single();
      if (error) throw error;
      setVersions(previous => [...previous.filter(v => v.id !== data.id), data].sort((a, b) => {
        if (a.version_date && !b.version_date) return -1;
        if (!a.version_date && b.version_date) return 1;
        return (b.version_date ?? "").localeCompare(a.version_date ?? "") || (b.created_at ?? "").localeCompare(a.created_at ?? "");
      }));
      setFeedback({ kind: "success", text: editing ? "Version updated." : "Previous version added to the public card page." });
      resetEditor();
    } catch (error) {
      await cleanupUnreferencedUploads(uploads, async () => supabase.from("card_versions")
        .select("image_url, notes_content").eq("id", versionId).eq("card_id", card.id).maybeSingle());
      setFeedback({ kind: "error", text: "Could not save version: " + errorText(error) });
    } finally { setSaving(false); onSavingChange(false); }
  }

  return <section className="panel form card-management version-manager" aria-labelledby="version-manager-title">
    <div className="manager-heading">
      <h2 id="version-manager-title">Version history: {card.name}</h2>
      <Link className="muted version-public-link" href={"/card/" + card.id}>View public card ↗</Link>
    </div>
    {loading ? <p className="muted" role="status">Loading versions…</p> : loadError ? <p className="notice error" role="alert">{loadError}</p> : versions.length ? <ul className="manage-card-list">
      {versions.map(version => <li key={version.id} className={editing?.id === version.id ? "selected" : ""}>
        <div className="manage-card-thumb">{version.image_url ? <img src={version.image_url} alt={version.version_name || "Previous version"}/> : <span aria-hidden="true">✦</span>}</div>
        <div className="manage-card-text"><b>{version.version_name || "Previous version"}</b>{version.version_date && <span className="muted">{formatCardDate(version.version_date)}</span>}{version.notes && <span className="muted version-preview-notes">{version.notes}</span>}</div>
        <button type="button" className="secondary edit-action" disabled={disabled} onClick={() => editVersion(version)}>{editing?.id === version.id ? "Editing" : "Edit"}</button>
        <button type="button" className="secondary edit-action" style={{ color: "#ff9b9b" }} disabled={disabled} aria-label={"Delete " + (version.version_name || "previous version")} onClick={() => void deleteVersion(version)}>Delete</button>
      </li>)}
    </ul> : <p className="muted">No previous versions added yet.</p>}
    <form className="form version-editor" onSubmit={saveVersion} ref={formRef}>
      <div className="manager-heading"><h2>{editing ? "Edit version" : "Add a previous version"}</h2>{editing && <button className="secondary" type="button" disabled={disabled} onClick={() => { resetEditor(); setFeedback(null); }}>Cancel edit</button>}</div>
      <div className="editor-dates">
        <label>Version name (optional)<input ref={nameRef} value={versionName} onChange={e => setVersionName(e.target.value)} placeholder="e.g. First prototype" disabled={disabled}/></label>
        <TypedDateField key={editing?.id ?? "new"} label="Version date (optional)" value={versionDate} onChange={setVersionDate} disabled={disabled}/>
      </div>
      {editing?.image_url && <div className="editor-image"><img src={editing.image_url} alt="Current version image"/><span className="muted">Choose a replacement only if needed.</span></div>}
      <label>{editing?.image_url ? "Replace version image (optional)" : "Version image"}<input ref={inputRef} type="file" accept="image/*" required={!editing?.image_url} disabled={disabled} onChange={e => setImage(e.target.files?.[0] ?? null)}/></label>
      <RichTextEditor key={editing?.id ?? "new"} label="Version notes" value={notes} onChange={setNotes} placeholder="What changed in this version?" disabled={disabled}/>
      <button type="submit" disabled={disabled || (!image && !editing?.image_url)}>{saving ? "Saving version…" : editing ? "Save version" : "Add previous version"}</button>
      {feedback && <p className={"notice " + feedback.kind} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}
    </form>
  </section>;
}
