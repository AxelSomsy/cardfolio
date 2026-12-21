export type ContentBlock =
  | { kind: "text"; text: string }
  | { kind: "image"; src: string; caption: string };

export type DraftBlock =
  | { kind: "text"; id: string; text: string }
  | { kind: "image"; id: string; src: string; caption: string; file?: File };

export const imageAccept = "image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp";
const acceptedTypes = new Set(imageAccept.split(","));
const empty = (id: string, text = ""): DraftBlock => ({ kind: "text", id, text });

export function imageFileError(file: File): string | null {
  if (!acceptedTypes.has(file.type)) return `"${file.name}" is not a supported image. Use PNG, JPEG, WebP, GIF, AVIF or BMP.`;
  if (!file.size || file.size > 20 * 1024 * 1024) return `"${file.name}" must be between 1 byte and 20 MB.`;
  return null;
}

function safeImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try { return new URL(value).protocol === "https:"; }
  catch { return false; }
}

export function readContent(stored: unknown, fallback: string | null | undefined): ContentBlock[] {
  if (Array.isArray(stored)) {
    const blocks: ContentBlock[] = [];
    for (const block of stored) {
      if (!block || typeof block !== "object") continue;
      if (block.kind === "text" && typeof block.text === "string") {
        blocks.push({ kind: "text", text: block.text });
      } else if (block.kind === "image" && safeImageUrl(block.src)) {
        blocks.push({ kind: "image", src: block.src, caption: typeof block.caption === "string" ? block.caption : "" });
      }
    }
    if (blocks.some(block => block.kind === "image")) return blocks;
  }
  return [{ kind: "text", text: fallback ?? "" }];
}

// Each image is surrounded by editable text, even when the text is empty.
export function makeDraft(stored: unknown = null, fallback = ""): DraftBlock[] {
  const draft: DraftBlock[] = [];
  let i = 0;
  const id = () => `initial-${i++}`;
  for (const block of readContent(stored, fallback)) {
    if (block.kind === "text") {
      const previous = draft[draft.length - 1];
      if (previous?.kind === "text") previous.text += block.text;
      else draft.push(empty(id(), block.text));
    } else {
      if (draft[draft.length - 1]?.kind !== "text") draft.push(empty(id()));
      draft.push({ ...block, id: id() });
    }
  }
  if (draft[draft.length - 1]?.kind !== "text") draft.push(empty(id()));
  return draft;
}

export function insertAtCursor(draft: DraftBlock[], blockId: string | undefined, offset: number, images: Extract<DraftBlock, {kind:"image"}>[], newId: () => string) {
  let index = draft.findIndex(block => block.id === blockId && block.kind === "text");
  if (index < 0) {
    for (let i = draft.length - 1; i >= 0; i--) {
      if (draft[i].kind === "text") { index = i; break; }
    }
    offset = Number.MAX_SAFE_INTEGER;
  }
  const original = draft[index];
  if (!original || original.kind !== "text" || !images.length) return { blocks: draft, nextTextId: undefined };
  const at = Math.max(0, Math.min(original.text.length, offset));
  const tailId = newId();
  const inserted: DraftBlock[] = [];
  images.forEach((image, i) => {
    inserted.push(image, empty(i === images.length - 1 ? tailId : newId(), i === images.length - 1 ? original.text.slice(at) : ""));
  });
  return {
    blocks: [...draft.slice(0, index), { ...original, text: original.text.slice(0, at) }, ...inserted, ...draft.slice(index + 1)],
    nextTextId: tailId
  };
}

export function removeDraftImage(draft: DraftBlock[], blockId: string): DraftBlock[] {
  const next: DraftBlock[] = [];
  for (const block of draft) {
    if (block.kind === "image" && block.id === blockId) continue;
    const previous = next[next.length - 1];
    if (previous?.kind === "text" && block.kind === "text") {
      next[next.length - 1] = { ...previous, text: previous.text + block.text };
    } else next.push(block);
  }
  return next.length ? next : makeDraft();
}

export function plainText(blocks: ContentBlock[]) {
  return blocks.filter((block): block is Extract<ContentBlock, {kind:"text"}> => block.kind === "text")
    .map(block => block.text).filter(text => text.length > 0).join("\n");
}

export function storedContent(blocks: ContentBlock[]): ContentBlock[] | null {
  return blocks.some(block => block.kind === "image") ? blocks : null;
}
