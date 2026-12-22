export type CollectionCard = {
  id: string;
  game_id: string | null;
  name: string;
  image_url: string | null;
  status: string | null;
  description: string | null;
  artist: string | null;
  publication_date: string | null;
  is_fan_card: boolean;
  modified_by_chatgpt: boolean | null;
};

export type CollectionFilters = {
  gameId: string;
  query: string;
  status: string;
  artist: string;
  fan: string;
  ai: string;
  releasedAfter: string;
  releasedBefore: string;
  sort: string;
};

const artistKey = (name: string) => "artist:" + name.trim().toLocaleLowerCase("en");

// Store individual credits as a semicolon-separated list, retaining the existing
// database field. Accept the existing joint credit without requiring a migration.
export function splitArtistCredits(value: string | null | undefined): string[] {
  const seen = new Set<string>();
  const credits = (value ?? "").split(/\s*[;\n]\s*|\s+&\s+/);
  return credits.map(name => name.trim()).filter(name => {
    if (!name || seen.has(artistKey(name))) return false;
    seen.add(artistKey(name));
    return true;
  });
}

export function serializeArtistCredits(names: string[]): string | null {
  return splitArtistCredits(names.join("; ")).join("; ") || null;
}
const releaseDate = (card: CollectionCard) =>
  card.status === "published" ? card.publication_date : null;

export function getArtistOptions(cards: CollectionCard[]) {
  const unique = new Map<string, string>();
  cards.forEach(card => {
    splitArtistCredits(card.artist).forEach(name => {
      if (!unique.has(artistKey(name))) unique.set(artistKey(name), name);
    });
  });
  return Array.from(unique.entries())
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
}

export function filterCollectionCards<T extends CollectionCard>(cards: T[], filters: CollectionFilters): T[] {
  const query = filters.query.trim().toLocaleLowerCase("en");
  const visible = cards.filter(card => {
    const date = releaseDate(card);
    const credits = splitArtistCredits(card.artist);
    const matchesArtist = filters.artist === "all" ||
      (filters.artist === "missing" ? credits.length === 0 : credits.some(name => artistKey(name) === filters.artist));
    return (
      (filters.gameId === "all" || card.game_id === filters.gameId) &&
      (filters.status === "all" || (card.status ?? "prototype") === filters.status) &&
      matchesArtist &&
      (filters.fan === "all" || (filters.fan === "fan" ? card.is_fan_card === true : card.is_fan_card !== true)) &&
      (filters.ai === "all" || (filters.ai === "modified" ? card.modified_by_chatgpt === true : card.modified_by_chatgpt !== true)) &&
      (!filters.releasedAfter || (!!date && date > filters.releasedAfter)) &&
      (!filters.releasedBefore || (!!date && date < filters.releasedBefore)) &&
      card.name.toLocaleLowerCase("en").includes(query)
    );
  });

  if (filters.sort === "release-newest" || filters.sort === "release-oldest") {
    const direction = filters.sort === "release-oldest" ? 1 : -1;
    return visible.sort((a, b) => {
      const first = releaseDate(a), second = releaseDate(b);
      if (!first && !second) return 0;
      if (!first) return 1;
      if (!second) return -1;
      return first.localeCompare(second) * direction;
    });
  }
  if (filters.sort === "artist") {
    return visible.sort((a, b) => {
      const first = splitArtistCredits(a.artist)[0], second = splitArtistCredits(b.artist)[0];
      if (!first && !second) return 0;
      if (!first) return 1;
      if (!second) return -1;
      return first.localeCompare(second, "en", { sensitivity: "base" });
    });
  }
  if (filters.sort === "status") {
    const rank = (status: string | null) => status === "published" ? 0 : status === "unreleased" ? 1 : 2;
    return visible.sort((a, b) => rank(a.status) - rank(b.status));
  }
  return visible;
}
