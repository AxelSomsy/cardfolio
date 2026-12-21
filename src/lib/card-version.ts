import type { ContentBlock } from "@/lib/rich-text";

export type CardVersion = {
  id: string;
  card_id: string | null;
  version_name: string | null;
  version_date: string | null;
  notes: string | null;
  notes_content: ContentBlock[] | null;
  image_url: string | null;
  created_at: string | null;
};
export const versionFields = "id, card_id, version_name, version_date, notes, notes_content, image_url, created_at";
