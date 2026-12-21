// Date-only fields must not shift by one day across visitor time zones.
const formatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export function formatCardDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) ? value : formatter.format(date);
}

// Align the editor's date preview with the database default in the owner's time zone.
export function todayDesignDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now);
  const get = (type: string) => parts.find(part => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// User-facing dates accept DD/MM/YYYY, DDMMYYYY, or an ISO date pasted from another source.
// Return "" for an empty field and null for an incomplete or impossible date.
export function parseTypedDate(value: string): string | null {
  const clean = value.trim();
  if (!clean) return "";
  let year: number, month: number, day: number;
  const iso = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const local = clean.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  const digits = clean.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (iso) { year = Number(iso[1]); month = Number(iso[2]); day = Number(iso[3]); }
  else if (local || digits) {
    const parts = (local || digits)!;
    day = Number(parts[1]); month = Number(parts[2]); year = Number(parts[3]);
  } else return null;
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return null;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > days[month - 1]) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function dateInputText(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const parts = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : isoDate;
}
