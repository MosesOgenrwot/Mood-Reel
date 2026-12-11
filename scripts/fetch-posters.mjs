// One-time script: node scripts/fetch-posters.mjs  (needs TMDB_API_KEY in your environment)
// Writes data/posters.json so the deployed app serves real posters without calling TMDB at runtime.
import { readFileSync, writeFileSync } from "node:fs";
const key = process.env.TMDB_API_KEY;
if (!key) { console.error("Set TMDB_API_KEY first (https://www.themoviedb.org/settings/api)."); process.exit(1); }
const src = readFileSync(new URL("../lib/data.ts", import.meta.url), "utf8");
const movies = [...src.matchAll(/m\("([^"]+)", "([^"]+)", (\d{4})/g)].map((x) => ({ id: x[1], title: x[2], year: x[3] }));
const bearer = key.length > 40, out = {};
for (const mv of movies) {
  const u = new URL("https://api.themoviedb.org/3/search/movie");
  u.searchParams.set("query", mv.title); u.searchParams.set("year", mv.year);
  if (!bearer) u.searchParams.set("api_key", key);
  const d = await (await fetch(u, { headers: bearer ? { Authorization: `Bearer ${key}` } : {} })).json();
  const p = d.results?.[0]?.poster_path;
  console.log(p ? "ok  " : "miss", mv.title); if (p) out[mv.id] = p;
}
writeFileSync(new URL("../data/posters.json", import.meta.url), JSON.stringify(out, null, 2));
console.log(`Saved ${Object.keys(out).length}/${movies.length} posters.`);
