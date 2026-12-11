import { NextResponse } from "next/server";
import { MOVIES, type Movie } from "@/lib/data";
import { genreFor, pagesFor, tmdb, tmdbConfigured, toMovie } from "@/lib/tmdb";
import { limited } from "@/lib/ratelimit";

/**
 * GET /api/search?q=matrix&page=1
 * Title search across all of TMDB. If q is a genre name ("horror", "sci-fi") it browses that genre by popularity instead.
 * Each page holds up to 100 movies (5 TMDB pages fetched in parallel). TMDB caps any query at 10,000 results.
 */
export async function GET(req: Request) {
  if (limited(req, "search", 60)) return NextResponse.json({ error: "Too many searches. Try again in a minute." }, { status: 429 });
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const page = Math.min(Math.max(Number(sp.get("page")) || 1, 1), 100);
  if (q.length < 2) return NextResponse.json({ source: "none", results: [], total: 0, page, hasMore: false });

  if (!tmdbConfigured()) {
    const n = q.toLowerCase();
    const results = MOVIES.filter((m) => m.title.toLowerCase().includes(n) || m.genres.some((g) => g.toLowerCase().includes(n)));
    return NextResponse.json({ source: "local", mode: "title", results, total: results.length, page: 1, hasMore: false });
  }

  const gid = genreFor(q), mode = gid ? "genre" : "title";
  const path = gid ? "/discover/movie" : "/search/movie";
  const base: Record<string, string> = gid
    ? { with_genres: String(gid), sort_by: "popularity.desc", "vote_count.gte": "20", include_adult: "false" }
    : { query: q, include_adult: "false" };
  const pages = pagesFor(page);
  if (!pages.length) return NextResponse.json({ source: "tmdb", mode, results: [], total: 0, page, hasMore: false });

  const settled = await Promise.allSettled(pages.map((p) => tmdb(path, { ...base, page: String(p) })));
  const ok = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
  if (!ok.length) return NextResponse.json({ error: "TMDB search is unavailable right now. Try again in a moment." }, { status: 502 });

  const seen = new Set<number>(), results: Movie[] = [];
  for (const d of ok) for (const r of d.results ?? []) if (!seen.has(r.id)) { seen.add(r.id); results.push(toMovie(r)); }
  const totalPages = Math.min(ok[0].total_pages ?? 0, 500);
  return NextResponse.json({ source: "tmdb", mode, results, total: Math.min(ok[0].total_results ?? results.length, 10000), page, hasMore: pages[pages.length - 1] < totalPages });
}
