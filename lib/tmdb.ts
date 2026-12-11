import type { Mood, Movie, Service } from "./data";

export const IMG = "https://image.tmdb.org/t/p/w500";
export const GENRES: Record<number, string> = { 28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western" };
const GENRE_MOODS: Record<string, Mood[]> = { Action: ["excited", "angry"], Adventure: ["excited", "curious"], Animation: ["happy", "nostalgic"], Comedy: ["happy"], Crime: ["curious", "anxious"], Documentary: ["curious", "calm"], Drama: ["sad", "calm"], Family: ["happy", "nostalgic"], Fantasy: ["curious", "calm"], History: ["curious", "nostalgic"], Horror: ["anxious"], Music: ["happy", "calm"], Mystery: ["curious", "anxious"], Romance: ["romantic", "happy"], "Sci-Fi": ["curious", "excited"], Thriller: ["anxious", "excited"], War: ["sad", "angry"], Western: ["nostalgic", "calm"] };
/** TMDB watch-provider ids mapped to the services MoodReel supports. */
export const PROVIDERS: Record<number, Service> = { 8: "netflix", 9: "prime", 119: "prime", 15: "hulu", 337: "disney", 531: "paramount" };

export const tmdbConfigured = () => !!process.env.TMDB_API_KEY;

export async function tmdb(path: string, params: Record<string, string> = {}) {
  const key = process.env.TMDB_API_KEY!;
  const bearer = key.length > 40, url = new URL("https://api.themoviedb.org/3" + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  if (!bearer) url.searchParams.set("api_key", key);
  const r = await fetch(url, { headers: bearer ? { Authorization: `Bearer ${key}` } : {}, next: { revalidate: 3600 } });
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
}

/** Converts a TMDB movie object (search result or detail) into a MoodReel Movie. */
export function toMovie(r: any): Movie {
  const genres: string[] = r.genres ? r.genres.map((g: any) => g.name) : (r.genre_ids ?? []).map((id: number) => GENRES[id]).filter(Boolean);
  const moods = [...new Set(genres.flatMap((g) => GENRE_MOODS[g] ?? []))];
  return {
    id: `tmdb-${r.id}`, title: r.title ?? "Untitled", year: r.release_date ? Number(r.release_date.slice(0, 4)) : 0,
    runtime: r.runtime ?? 0, rating: Math.round((r.vote_average ?? 0) * 10) / 10, genres, moods, services: [],
    overview: r.overview || "No description available.", poster: r.poster_path ?? null,
  };
}

const GENRE_IDS: Record<string, number> = {
  ...Object.fromEntries(Object.entries(GENRES).map(([id, n]) => [n.toLowerCase().replace(/-/g, " "), Number(id)])),
  scifi: 878, "science fiction": 878, musical: 10402, kids: 10751,
};
/** If the whole query is a genre name ("horror", "sci-fi"), returns its TMDB genre id so we can browse the genre instead of title-matching. */
export function genreFor(q: string): number | null { return GENRE_IDS[q.trim().toLowerCase().replace(/-/g, " ")] ?? null; }

export const TMDB_PAGES_PER_CHUNK = 5; // 5 TMDB pages x 20 results = 100 movies per API page
/** TMDB page numbers covered by one of our 100-result pages. TMDB serves at most 500 pages (10,000 movies) per query. */
export function pagesFor(page: number, per = TMDB_PAGES_PER_CHUNK, max = 500): number[] {
  const first = (page - 1) * per + 1;
  return Array.from({ length: per }, (_, i) => first + i).filter((p) => p <= max);
}
