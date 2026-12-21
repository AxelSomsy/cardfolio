export type ManagedCardSort = "newest" | "oldest" | "game-newest" | "game-oldest" | "name";

type ManagedCard = { id: string; name: string; game_id: string | null; created_at: string | null };
type Game = { id: string; name: string };
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function filterAndSortManagedCards<T extends ManagedCard>(
  cards: T[], games: Game[], gameId: string, search: string, sort: ManagedCardSort
): T[] {
  const query = search.trim().toLocaleLowerCase("en");
  const names = new Map(games.map(game => [game.id, game.name]));
  const filtered = cards.filter(card =>
    (gameId === "all" || card.game_id === gameId) &&
    card.name.toLocaleLowerCase("en").includes(query)
  );
  const byName = (a: T, b: T) => collator.compare(a.name, b.name) || a.id.localeCompare(b.id);
  const byDate = (a: T, b: T, oldest: boolean) => {
    const first = a.created_at ? Date.parse(a.created_at) : NaN;
    const second = b.created_at ? Date.parse(b.created_at) : NaN;
    if (!Number.isFinite(first)) return Number.isFinite(second) ? 1 : 0;
    if (!Number.isFinite(second)) return -1;
    return (oldest ? first - second : second - first);
  };
  return filtered.sort((a, b) => {
    if (sort === "name") return byName(a, b);
    if (sort === "game-newest" || sort === "game-oldest") {
      const first = a.game_id ? names.get(a.game_id) : undefined;
      const second = b.game_id ? names.get(b.game_id) : undefined;
      if (!first && second) return 1;
      if (first && !second) return -1;
      const group = first && second ? collator.compare(first, second) : 0;
      if (group) return group;
    }
    return byDate(a, b, sort === "oldest" || sort === "game-oldest") || byName(a, b);
  });
}
