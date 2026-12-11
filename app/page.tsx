"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MOVIES, SERVICES, type Movie, type Service } from "@/lib/data";
import { MOODS, type Rec } from "@/lib/recommender";

const GRADS: Record<string, string> = { Action: "#b3261e,#2b0b0b", Animation: "#1e88e5,#0b1f3a", Comedy: "#f9a825,#3a2a05", Drama: "#6a4c93,#1a1030", Horror: "#37474f,#050607", Romance: "#d81b60,#2f0b1c", "Sci-Fi": "#00acc1,#06232b", Thriller: "#5d4037,#140c0a", Fantasy: "#43a047,#0c2210", Family: "#26a69a,#082623", Mystery: "#7e57c2,#150d26", Crime: "#455a64,#0a1013", Musical: "#ec407a,#2b0a16" };
const grad = (m: Movie) => `linear-gradient(160deg,${(GRADS[m.genres[0]] ?? "#1e88e5,#0b1f3a").split(",").join(" 0%,")} 100%)`;

function Poster({ m, match }: { m: Movie; match?: number }) {
  const src = m.poster ? `https://image.tmdb.org/t/p/w500${m.poster}` : m.id.startsWith("tmdb-") ? null : `/api/poster/${m.id}`;
  const [broken, setBroken] = useState(!src);
  useEffect(() => setBroken(!src), [src]);
  return (<div className="poster" style={{ ["--pg" as string]: grad(m) }}>
    {!broken ? <img src={src!} alt={`${m.title} poster`} loading="lazy" onError={() => setBroken(true)} /> : m.title}
    {match !== undefined && <span className="badge">{match}% match</span>}</div>);
}

function Grid({ items, open }: { items: Movie[]; open: (m: Movie) => void }) {
  return (<div className="grid">{items.map((m) => (
    <button key={m.id} className="card gcard" onClick={() => open(m)}><Poster m={m} />
      <div className="gt">{m.title}</div><div className="gm">{m.year || "Year unknown"}</div><div className="gm">{m.genres.join(", ") || "No genre listed"}</div></button>))}</div>);
}

function Row({ title, items, open }: { title: string; items: Rec[]; open: (m: Movie) => void }) {
  if (!items.length) return null;
  return (<section aria-label={title}><h2 className="rowh">{title}</h2><div className="scroller">
    {items.map((r) => (<button key={r.movie.id} className="card" onClick={() => open(r.movie)} aria-label={`${r.movie.title}, ${r.match}% match`}>
      <Poster m={r.movie} match={r.match} />
      <div className="dots">{r.movie.services.map((s) => <i key={s} className="dot" style={{ ["--c" as string]: SERVICES[s].color }} title={SERVICES[s].name} />)}</div>
    </button>))}</div></section>);
}

function Camera({ onMood, onClose }: { onMood: (m: string) => void; onClose: () => void }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState("Starting camera…"); const [busy, setBusy] = useState(false);
  useEffect(() => {
    let stream: MediaStream | undefined;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" } })
      .then((st) => { stream = st; if (vid.current) vid.current.srcObject = st; setMsg("Look at the camera, then press Detect my mood."); })
      .catch(() => setMsg("Camera access was blocked. Allow camera permission in your browser and try again."));
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);
  const snap = () => {
    const v = vid.current; if (!v || !v.videoWidth) return;
    setBusy(true);
    const c = document.createElement("canvas"); c.width = Math.min(v.videoWidth, 640); c.height = Math.round((c.width * v.videoHeight) / v.videoWidth);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob(async (b) => {
      try {
        const fd = new FormData(); fd.append("image", b!, "face.jpg");
        const r = await fetch("/api/emotion/face", { method: "POST", body: fd }); const d = await r.json();
        if (!r.ok) throw new Error(d.error); onMood(d.mood); onClose();
      } catch (e: any) { setMsg(e.message || "Could not detect a mood. Try again."); setBusy(false); }
    }, "image/jpeg", 0.85);
  };
  return (<div className="modal" role="dialog" aria-modal="true" aria-label="Detect mood from camera"><div className="sheet" style={{ padding: 20 }}>
    <video ref={vid} autoPlay playsInline muted style={{ width: "100%", borderRadius: 10, transform: "scaleX(-1)" }} />
    <p className="note">{msg}</p><p className="note">MoodReel does not store your photo. It is only used to read a mood.</p>
    <div className="btns" style={{ marginTop: 12 }}><button className="btn play" disabled={busy} onClick={snap}>{busy ? "Detecting…" : "Detect my mood"}</button><button className="btn info" onClick={onClose}>Cancel</button></div></div></div>);
}

export default function Home() {
  const [text, setText] = useState(""); const [moods, setMoods] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]); const [intent, setIntent] = useState<"match" | "lift">("lift");
  const [saved, setSaved] = useState<string[]>([]); const [sel, setSel] = useState<Movie | null>(null);
  const [data, setData] = useState<{ results: Rec[]; moods: string[]; detected: string[]; similar: Movie[] } | null>(null);
  const [err, setErr] = useState(""); const [listOnly, setListOnly] = useState(false);
  const [query, setQuery] = useState(""); const [genre, setGenre] = useState(""); const [searching, setSearching] = useState(false);
  type Hits = { q: string; results: Movie[]; source: string; mode?: string; total: number; page: number; hasMore: boolean; error?: string };
  const [hits, setHits] = useState<Hits | null>(null); const [loadingMore, setLoadingMore] = useState(false);
  const qRef = useRef(""); const [faceOn, setFaceOn] = useState(false); const [cam, setCam] = useState(false);
  const [cache, setCache] = useState<Record<string, Movie>>({});

  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem("moodreel:list") ?? "[]")); } catch {} try { setCache(JSON.parse(localStorage.getItem("moodreel:cache") ?? "{}")); } catch {} }, []);
  const toggleSave = (m: Movie) => {
    setSaved((x) => { const n = x.includes(m.id) ? x.filter((v) => v !== m.id) : [...x, m.id]; try { localStorage.setItem("moodreel:list", JSON.stringify(n)); } catch {} return n; });
    if (m.id.startsWith("tmdb-")) setCache((c) => { const n = { ...c, [m.id]: m }; try { localStorage.setItem("moodreel:cache", JSON.stringify(n)); } catch {} return n; });
  };

  const run = useCallback(async (similarTo?: string) => {
    setErr("");
    try {
      const r = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, moods, services, intent, liked: saved, similarTo }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d);
    } catch (e: any) { setErr(e.message || "Could not load recommendations. Check your connection and try again."); }
  }, [text, moods, services, intent, saved]);
  useEffect(() => { run(sel?.id); }, [moods, services, intent, sel?.id]); // eslint-disable-line

  useEffect(() => { fetch("/api/emotion/face").then((r) => r.json()).then((d) => setFaceOn(!!d.enabled)).catch(() => {}); }, []);

  useEffect(() => {
    const q = query.trim(); qRef.current = q;
    if (q.length < 2) { setHits(null); setSearching(false); return; }
    let off = false; setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`); const d = await r.json(); if (off) return;
        setHits(r.ok ? { q, page: 1, hasMore: false, total: 0, results: [], source: "tmdb", ...d } : { q, results: [], source: "tmdb", total: 0, page: 1, hasMore: false, error: d.error }); setGenre("");
      } catch { if (!off) setHits({ q, results: [], source: "tmdb", total: 0, page: 1, hasMore: false, error: "Search failed. Check your connection and try again." }); }
      if (!off) setSearching(false);
    }, 350);
    return () => { off = true; clearTimeout(t); };
  }, [query]);

  // Keep loading 100 more movies at a time until at least 1,000 are loaded (or the results run out).
  const loadMore = useCallback(async () => {
    if (!hits || !hits.hasMore || loadingMore) return;
    const q = hits.q; setLoadingMore(true);
    try {
      const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&page=${hits.page + 1}`); const d = await r.json();
      if (qRef.current !== q) return;
      if (!r.ok) throw new Error(d.error);
      setHits((h) => { if (!h || h.q !== q) return h; const seen = new Set(h.results.map((m) => m.id)); return { ...h, results: [...h.results, ...d.results.filter((m: Movie) => !seen.has(m.id))], page: d.page, hasMore: d.hasMore, total: d.total }; });
    } catch (e: any) { setHits((h) => (h && h.q === q ? { ...h, hasMore: false, error: e.message || "Could not load more movies." } : h)); }
    finally { setLoadingMore(false); }
  }, [hits, loadingMore]);
  useEffect(() => { if (hits && hits.hasMore && !loadingMore && hits.results.length < 1000) loadMore(); }, [hits, loadingMore, loadMore]);


  useEffect(() => {
    if (!sel || !sel.id.startsWith("tmdb-")) return;
    let off = false;
    fetch(`/api/movie/${sel.id}`).then((r) => r.json()).then((d) => { if (!off && d.movie) setSel((p) => (p && p.id === d.movie.id ? d.movie : p)); }).catch(() => {});
    return () => { off = true; };
  }, [sel?.id]); // eslint-disable-line

  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const results = data?.results ?? [];
  const listMovies = saved.map((id) => MOVIES.find((m) => m.id === id) ?? cache[id]).filter(Boolean) as Movie[];
  const genreList = [...new Set((hits?.results ?? []).flatMap((m) => m.genres))].sort();
  const shown = (hits?.results ?? []).filter((m) => !genre || m.genres.includes(genre));
  const hero = results[0];

  return (<>
    <header className="nav"><span className="logo">Mood<b>Reel</b></span><input className="search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search any movie by name" aria-label="Search movies by name" maxLength={100} /><span className="sp" />
      <button className="mylist" aria-pressed={listOnly} onClick={() => setListOnly(!listOnly)}>My List ({saved.length})</button></header>

    <section className="hero" style={{ ["--hg" as string]: hero ? grad(hero.movie) : "none" }}>
      {hero ? (<div>
        <div className="meta"><span className="match">{hero.match}% match</span><span>{hero.movie.year}</span><span>{hero.movie.runtime} min</span><span>★ {hero.movie.rating}</span></div>
        <h1>{hero.movie.title}</h1><p>{hero.movie.overview}</p>
        <div className="btns"><a className="btn play" href={SERVICES[hero.movie.services[0]].url} target="_blank" rel="noreferrer">Watch on {SERVICES[hero.movie.services[0]].name}</a>
          <button className="btn info" onClick={() => setSel(hero.movie)}>More info</button></div></div>)
        : <div><h1>Nothing here yet</h1><p>Loading your picks…</p></div>}
      {hero && <div className="hero-poster"><Poster m={hero.movie} /></div>}
    </section>

    <section className="studio" aria-label="Mood studio">
      <h2>How are you feeling?</h2>
      <div className="chips" role="group" aria-label="Moods">{MOODS.map((m) => <button key={m.id} className="chip" aria-pressed={moods.includes(m.id)} onClick={() => toggle(moods, m.id, setMoods)}>{m.emoji} {m.label}</button>)}{faceOn && <button className="chip" onClick={() => setCam(true)}>📷 Detect from my face</button>}</div>
      <div className="row-in">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} placeholder="Or describe it: “tired after exams and want something cozy”" aria-label="Describe your mood" maxLength={500} />
        <div className="seg" role="group" aria-label="Goal"><button aria-pressed={intent === "match"} onClick={() => setIntent("match")}>Match my mood</button><button aria-pressed={intent === "lift"} onClick={() => setIntent("lift")}>Lift my mood</button></div>
        <button className="go" onClick={() => run()}>Find movies</button></div>
      <div className="chips" style={{ marginTop: 12 }} role="group" aria-label="Streaming services">{(Object.keys(SERVICES) as Service[]).map((s) => <button key={s} className="chip svc" style={{ ["--c" as string]: SERVICES[s].color }} aria-pressed={services.includes(s)} onClick={() => toggle(services, s, setServices)}>{SERVICES[s].name}</button>)}</div>
      {data && data.detected.length > 0 && <p className="note">Detected from your text: {data.detected.join(", ")}</p>}
      {err && <p className="note" role="alert" style={{ color: "#ff8a80" }}>{err}</p>}
    </section>

    <main>
      {hits && (<section aria-label="Search results"><h2 className="rowh">{searching ? "Searching…" : `Results for “${query.trim()}”`}</h2>
        {!searching && hits.source === "tmdb" && !hits.error && <p className="note" style={{ padding: "0 4vw" }}>{hits.total.toLocaleString()} {hits.mode === "genre" ? "popular movies in this genre" : "movies found"}{hits.total >= 10000 ? " (TMDB lists up to 10,000 per search)" : ""}. Showing {shown.length.toLocaleString()}{loadingMore ? ", loading more…" : ""}.</p>}
        {hits.source === "local" && <p className="note" style={{ padding: "0 4vw" }}>Showing the built-in catalogue only. Add TMDB_API_KEY to search every TMDB movie.</p>}
        {hits.error && <p className="note" role="alert" style={{ padding: "0 4vw", color: "#ff8a80" }}>{hits.error}</p>}
        {genreList.length > 0 && <div className="chips" style={{ padding: "8px 4vw 0" }} role="group" aria-label="Filter results by genre">{genreList.map((g) => <button key={g} className="chip" aria-pressed={genre === g} onClick={() => setGenre(genre === g ? "" : g)}>{g}</button>)}</div>}
        {shown.length > 0 ? <Grid items={shown} open={setSel} /> : !searching && !hits.error && <p className="empty">No movies found. Check the spelling or try a shorter title.</p>}
        {hits.hasMore && !loadingMore && hits.results.length >= 1000 && <div style={{ padding: "0 4vw" }}><button className="btn save" onClick={loadMore}>Load 100 more</button></div>}</section>)}
      {listOnly ? (<><h2 className="rowh">My List</h2>{listMovies.length ? <Grid items={listMovies} open={setSel} /> : <p className="empty">Save a title to build My List.</p>}</>) : (<>
      {!results.length && <p className="empty">No matches. Try another mood or turn off a streaming filter.</p>}
      <Row title={moods.length || text ? "Top picks for your mood" : "Top rated right now"} items={results.slice(0, 12)} open={setSel} />
      {(Object.keys(SERVICES) as Service[]).map((s) => <Row key={s} title={`Because it's on ${SERVICES[s].name}`} items={results.filter((r) => r.movie.services.includes(s)).slice(0, 10)} open={setSel} />)}
    </>)}
    </main>

    {sel && (<div className="modal" onClick={() => setSel(null)} role="dialog" aria-modal="true" aria-label={sel.title}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="top" style={{ ["--pg" as string]: grad(sel) }}><div className="thumb"><Poster m={sel} /></div><h1>{sel.title}</h1></div>
        <div className="body"><button className="close" onClick={() => setSel(null)} aria-label="Close">×</button>
          <div className="meta"><span>{sel.year}</span>{sel.runtime > 0 && <span>{sel.runtime} min</span>}<span>★ {sel.rating}</span></div>
          <p style={{ margin: "8px 0 14px" }}>{sel.overview}</p>
          <div>{sel.genres.map((g) => <span key={g} className="pill">{g}</span>)}{sel.moods.map((g) => <span key={g} className="pill">{g}</span>)}</div>
          <p className="note" style={{ margin: "8px 0" }}>Streaming on</p>
          {!sel.services.length && <p className="note">Not listed on these five services in your region.</p>}<div>{sel.services.map((s) => <a key={s} className="pill svcpill" style={{ ["--c" as string]: SERVICES[s].color }} href={SERVICES[s].url} target="_blank" rel="noreferrer">{SERVICES[s].name}</a>)}</div>
          <div className="btns" style={{ margin: "14px 0" }}><button className="btn save" onClick={() => toggleSave(sel)}>{saved.includes(sel.id) ? "Remove from My List" : "Add to My List"}</button></div>
          {data && data.similar.length > 0 && <><h2 className="rowh" style={{ padding: 0 }}>More like this</h2><div className="scroller" style={{ padding: "6px 0" }}>
            {data.similar.map((m) => <button key={m.id} className="card" onClick={() => setSel(m)}><Poster m={m} /></button>)}</div></>}
        </div></div></div>)}
  {cam && <Camera onMood={(m) => setMoods([m])} onClose={() => setCam(false)} />}
    <footer className="empty" style={{ fontSize: ".8rem" }}>This product uses the TMDB API but is not endorsed or certified by TMDB.</footer>
  </>);
}
