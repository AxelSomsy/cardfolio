"use client";

import { useEffect, useRef, useState, type ClipboardEvent } from "react";
import { imageAccept, imageFileError, insertAtCursor, removeDraftImage, type DraftBlock } from "@/lib/rich-text";

type ImageDraft = Extract<DraftBlock, {kind:"image"}>;
type Props = {
  label: string;
  value: DraftBlock[];
  onChange: (value: DraftBlock[]) => void;
  disabled?: boolean;
  placeholder?: string;
};

function ImagePreview({ block }: { block: ImageDraft }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!block.file) { setPreview(block.src); return; }
    const url = URL.createObjectURL(block.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [block.file, block.src]);
  return preview ? <img src={preview} alt={block.caption || block.file?.name || "Inserted image"}/> : null;
}

export default function RichTextEditor({ label, value, onChange, disabled, placeholder }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const fields = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const cursor = useRef<{id?: string; offset: number}>({ offset: Number.MAX_SAFE_INTEGER });
  const [error, setError] = useState("");

  function remember(id: string, field: HTMLTextAreaElement) {
    cursor.current = { id, offset: field.selectionEnd };
  }
  function insert(files: File[]) {
    if (disabled || !files.length) return;
    const problem = files.map(imageFileError).find(Boolean);
    if (problem) { setError(problem); return; }
    setError("");
    const images: ImageDraft[] = files.map(file => ({
      kind: "image", id: crypto.randomUUID(), file, src: "", caption: ""
    }));
    const result = insertAtCursor(value, cursor.current.id, cursor.current.offset, images, () => crypto.randomUUID());
    onChange(result.blocks);
    if (result.nextTextId) {
      const id = result.nextTextId;
      cursor.current = { id, offset: 0 };
      requestAnimationFrame(() => { const field = fields.current[id]; field?.focus(); field?.setSelectionRange(0, 0); });
    }
  }
  function pasteImage(event: ClipboardEvent<HTMLTextAreaElement>, blockId: string) {
    const images = Array.from(event.clipboardData.files).filter(file => file.type.startsWith("image/"));
    if (!images.length) return;
    event.preventDefault();
    remember(blockId, event.currentTarget);
    insert(images);
  }

  return <fieldset className="rich-editor" disabled={disabled}>
    <legend>{label}</legend>
    <div className="rich-editor-toolbar">
      <button type="button" className="secondary insert-image-button" onClick={() => picker.current?.click()} disabled={disabled}>+ Insert image</button>
      <span className="muted">Place the cursor in the text, then insert or paste an image.</span>
      <input ref={picker} type="file" accept={imageAccept} multiple hidden onChange={event => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        insert(files);
      }}/>
    </div>
    {error && <p className="notice error" role="alert">{error}</p>}
    <div className="rich-editor-body">
      {value.map((block, i) => block.kind === "text" ?
        <textarea key={block.id} ref={element => { fields.current[block.id] = element; }} aria-label={value.length === 1 ? label : `${label} — text part ${i + 1}`}
          placeholder={i === 0 ? placeholder : "Continue writing…"} rows={value.length === 1 ? 4 : Math.min(9, Math.max(2, block.text.split("\n").length + 1))}
          value={block.text} onFocus={event => remember(block.id, event.currentTarget)} onSelect={event => remember(block.id, event.currentTarget)}
          onClick={event => remember(block.id, event.currentTarget)} onKeyUp={event => remember(block.id, event.currentTarget)}
          onPaste={event => pasteImage(event, block.id)}
          onChange={event => { remember(block.id, event.currentTarget); onChange(value.map(item => item.id === block.id ? { ...block, text: event.target.value } : item)); }}/> :
        <div className="rich-editor-image" key={block.id}>
          <ImagePreview block={block}/>
          <label>Image caption (optional)<input value={block.caption} onChange={event => onChange(value.map(item => item.id === block.id ? { ...block, caption: event.target.value } : item))} placeholder="Describe this image"/></label>
          <button type="button" className="secondary remove-inline-image" onClick={() => { onChange(removeDraftImage(value, block.id)); setError(""); }}>Remove image</button>
        </div>)}
    </div>
  </fieldset>;
}
