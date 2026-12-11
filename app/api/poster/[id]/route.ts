import { NextResponse } from "next/server";
import { MOVIES } from "@/lib/data";
import { posterSvg } from "@/lib/poster";
import cached from "@/data/posters.json";

const IMG = "https://image.tmdb.org/t/p/w500";
const CACHE = "public, s-maxage=86400, stale-while-revalidate=604800";

/** Poster resolution: 1) data/posters.json (built by scripts/fetch-posters.mjs)  2) live TMDB lookup if TMDB_API_KEY is set  3) generated SVG poster. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const movie = MOVIES.find((m) => m.id === id);
  if (!movie) return new NextResponse("Not found", { status: 404 });

  const known = (cached as Record<string, string>)[movie.id];
  if (known) return NextResponse.redirect(IMG + known, { status: 302, headers: { "Cache-Control": CACHE } });

  const key = process.env.TMDB_API_KEY;
  if (key) {
    try {
      const bearer = key.length > 40, url = new URL("https://api.themoviedb.org/3/search/movie");
      url.searchParams.set("query", movie.title); url.searchParams.set("year", String(movie.year));
      if (!bearer) url.searchParams.set("api_key", key);
      const r = await fetch(url, { headers: bearer ? { Authorization: `Bearer ${key}` } : {}, next: { revalidate: 86400 } });
      const path = (await r.json()).results?.[0]?.poster_path;
      if (path) return NextResponse.redirect(IMG + path, { status: 302, headers: { "Cache-Control": CACHE } });
    } catch { /* fall through to generated poster */ }
  }
  return new NextResponse(posterSvg(movie), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": CACHE } });
}
