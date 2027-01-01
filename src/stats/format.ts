import { getLanguage, t } from "../app/language";

const locale = () => (getLanguage() === "nl" ? "nl-NL" : "en-GB");

export const n = (x: number) => x.toLocaleString(locale());
export const pct = (part: number, of: number) => (of ? `${Math.round((part / of) * 100)}%` : "–");
export const oneDecimal = (x: number | null) =>
  x === null ? "–" : x.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** A length of time, as a person says it: 40 s, 12 min, 1 h 05 min. */
export function duration(ms: number | null): string {
  if (ms === null) return "–";
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return `${Math.round(ms / 1000)} s`;
  if (minutes < 60) return `${minutes} min`;
  return t("{hours} h {minutes} min", {
    hours: Math.floor(minutes / 60),
    minutes: String(minutes % 60).padStart(2, "0"),
  });
}

export const date = (time: number) =>
  new Date(time).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
export const dateTime = (time: number) => new Date(time).toLocaleString(locale());
const ofDay = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(locale(), { ...options, timeZone: "UTC" });
export const dayLabel = (day: string) => ofDay(day, { day: "numeric", month: "short" });
export const monthLabel = (day: string) => ofDay(day, { month: "short" });

/** A country's name from its code ("T1": Cloudflare's code for Tor). */
export function countryName(code: string): string {
  if (code === "T1") return "Tor";
  try {
    return new Intl.DisplayNames([getLanguage()], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** The flag emoji of a country code (two letters where the system has no flags). */
export const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
    : "";
