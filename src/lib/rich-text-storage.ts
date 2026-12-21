import { supabase } from "@/lib/supabase";
import { imageFileError, type ContentBlock, type DraftBlock } from "@/lib/rich-text";

export type FreshUpload = { path: string; url: string };

export async function uploadArtwork(file: File, path: string, uploads: FreshUpload[], validate = false) {
  if (validate) {
    const problem = imageFileError(file);
    if (problem) throw new Error(problem);
  }
  const { error } = await supabase.storage.from("card-image").upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  const url = supabase.storage.from("card-image").getPublicUrl(path).data.publicUrl;
  uploads.push({ path, url });
  return url;
}

export async function saveContent(draft: DraftBlock[], prefix: string, uploads: FreshUpload[]): Promise<ContentBlock[]> {
  const blocks: ContentBlock[] = [];
  for (const block of draft) {
    if (block.kind === "text") blocks.push({ kind: "text", text: block.text });
    else {
      const src = block.file
        ? await uploadArtwork(block.file, prefix + "/" + crypto.randomUUID() + "-" + block.file.name.replace(/[^a-zA-Z0-9._-]/g, "-"), uploads, true)
        : block.src;
      blocks.push({ kind: "image", src, caption: block.caption });
    }
  }
  return blocks;
}

// Only remove fresh, unique upload paths after a successful reference check.
// A failed request may have committed; never delete existing or uncertain references.
export async function cleanupUnreferencedUploads(uploads: FreshUpload[], readSaved: () => Promise<{data: unknown; error: unknown}>) {
  if (!uploads.length) return;
  try {
    const { data, error } = await readSaved();
    if (error) return;
    const references = JSON.stringify(data ?? {});
    const unused = uploads.filter(upload => !references.includes(upload.url)).map(upload => upload.path);
    if (unused.length) await supabase.storage.from("card-image").remove(unused);
  } catch { /* Leave uploads untouched if the outcome is uncertain. */ }
}
