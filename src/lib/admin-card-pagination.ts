export const CARDS_PER_PAGE = 5;

export function paginateCards<T>(cards: T[], requestedPage: number) {
  const pageCount = Math.max(1, Math.ceil(cards.length / CARDS_PER_PAGE));
  const page = Math.max(1, Math.min(pageCount, Math.trunc(requestedPage) || 1));
  const start = (page - 1) * CARDS_PER_PAGE;
  const items = cards.slice(start, start + CARDS_PER_PAGE);
  return { page, pageCount, items, from: items.length ? start + 1 : 0, to: start + items.length };
}

export function pageButtons(page: number, pageCount: number): Array<number | "ellipsis"> {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const numbers = new Set<number>([1, pageCount]);
  const start = Math.max(2, Math.min(page - 2, pageCount - 5));
  const end = Math.min(pageCount - 1, start + 4);
  for (let n = start; n <= end; n++) numbers.add(n);
  const result: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const n of Array.from(numbers).sort((a, b) => a - b)) {
    if (previous && n > previous + 1) {
      if (n === previous + 2) result.push(previous + 1);
      else result.push("ellipsis");
    }
    result.push(n);
    previous = n;
  }
  return result;
}
