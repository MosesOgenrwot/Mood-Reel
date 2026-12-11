import type { Mood } from "./data";
import { MOODS } from "./recommender";

const isMood = (m: unknown): m is Mood => typeof m === "string" && MOODS.some((x) => x.id === m);
const base = () => process.env.EMOTION_SERVICE_URL?.replace(/\/+$/, "");
const auth = (): Record<string, string> => (process.env.EMOTION_SERVICE_KEY ? { "x-api-key": process.env.EMOTION_SERVICE_KEY } : {});

export const emotionEnabled = () => !!base();

/** Asks the Python service for a mood. Returns null on any failure so callers can fall back to keywords. */
export async function remoteTextMood(text: string): Promise<Mood | null> {
  if (!base()) return null;
  try {
    const r = await fetch(`${base()}/emotion/text`, { method: "POST", headers: { "Content-Type": "application/json", ...auth() }, body: JSON.stringify({ text: text.slice(0, 500) }), signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const d = await r.json(); return isMood(d.mood) ? d.mood : null;
  } catch { return null; }
}

export async function remoteFaceMood(file: Blob): Promise<Mood | null> {
  if (!base()) return null;
  const fd = new FormData(); fd.append("file", file, "face.jpg");
  const r = await fetch(`${base()}/emotion/face`, { method: "POST", headers: auth(), body: fd, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Emotion service ${r.status}`);
  const d = await r.json(); return isMood(d.mood) ? d.mood : null;
}
