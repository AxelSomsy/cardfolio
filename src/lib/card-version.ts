export type CardVersion = {
  id: string;
  card_id: string | null;
  version_name: string | null;
  version_date: string | null;
  notes: string | null;
  image_url: string | null;
  created_at: string | null;
};
export const versionFields = "id, card_id, version_name, version_date, notes, image_url, created_at";
