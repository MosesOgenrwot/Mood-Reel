import type { Movie } from "./data";

const PALETTE: Record<string, [string, string]> = {
  Action: ["#e53935", "#1a0505"], Animation: ["#1e88e5", "#06152b"], Comedy: ["#fbc02d", "#2e2004"], Drama: ["#8e5bd6", "#150a28"],
  Horror: ["#546e7a", "#040506"], Romance: ["#ec407a", "#2a0a18"], "Sci-Fi": ["#00bcd4", "#041d24"], Thriller: ["#8d6e63", "#120a08"],
  Fantasy: ["#4caf50", "#0a200d"], Family: ["#26a69a", "#06201e"], Mystery: ["#7e57c2", "#120a22"], Crime: ["#607d8b", "#080d10"], Musical: ["#f06292", "#260814"],
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

function wrap(title: string, max = 13): string[] {
  const lines: string[] = []; let cur = "";
  for (const w of title.split(" ")) { if ((cur + " " + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur); return lines.slice(0, 4);
}

/** Generates a designed 2:3 poster (SVG) so every title has artwork even without TMDB. */
export function posterSvg(m: Movie): string {
  const [a, b] = PALETTE[m.genres[0]] ?? ["#1e88e5", "#06152b"];
  const h = hash(m.id), cx = 80 + (h % 240), cy = 120 + ((h >> 8) % 160), r = 120 + ((h >> 16) % 100);
  const lines = wrap(m.title); const size = lines.some((l) => l.length > 10) ? 46 : 56;
  const startY = 360 - ((lines.length - 1) * size) / 2;
  const text = lines.map((l, i) => `<text x="200" y="${startY + i * (size + 6)}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="${size}" fill="#fff" letter-spacing="-1">${esc(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" role="img" aria-label="${esc(m.title)} poster">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<radialGradient id="s" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
<rect width="400" height="600" fill="url(#g)"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" opacity=".12"/><circle cx="${400 - cx}" cy="${600 - cy}" r="${r * 0.7}" fill="#000" opacity=".25"/>
<path d="M-20 ${420 + (h % 60)} L420 ${300 + (h % 90)} L420 600 L-20 600Z" fill="#000" opacity=".3"/>
<rect width="400" height="600" fill="url(#s)"/>
<rect x="14" y="14" width="372" height="572" rx="10" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
<text x="200" y="64" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="18" fill="#fff" fill-opacity=".8">★ ${m.rating}</text>
${text}
<text x="200" y="520" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="20" fill="#fff" fill-opacity=".9">${esc(m.genres.join(" · "))}</text>
<text x="200" y="555" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="18" fill="#fff" fill-opacity=".7">${m.year}</text></svg>`;
}
