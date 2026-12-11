import { NextResponse } from "next/server";
import { MOVIES, type Service } from "@/lib/data";
import { PROVIDERS, tmdb, tmdbConfigured, toMovie } from "@/lib/tmdb";

/** GET /api/movie/{id}: full details for a catalogue or TMDB movie, including where to stream it in TMDB_REGION (default US). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const local = MOVIES.find((m) => m.id === id);
  if (local) return NextResponse.json({ movie: local });
  if (!/^tmdb-\d+$/.test(id) || !tmdbConfigured()) return NextResponse.json({ error: "Movie not found." }, { status: 404 });
  try {
    const d = await tmdb(`/movie/${id.slice(5)}`, { append_to_response: "watch/providers" });
    const region = process.env.TMDB_REGION ?? "US", offer = d["watch/providers"]?.results?.[region] ?? {};
    const services = new Set<Service>();
    for (const list of [offer.flatrate, offer.free, offer.ads]) for (const p of list ?? []) if (PROVIDERS[p.provider_id]) services.add(PROVIDERS[p.provider_id]);
    return NextResponse.json({ movie: { ...toMovie(d), services: [...services] } });
  } catch {
    return NextResponse.json({ error: "Could not load movie details." }, { status: 502 });
  }
}
