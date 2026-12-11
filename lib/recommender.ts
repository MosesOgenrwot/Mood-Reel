import { MOVIES, type Mood, type Movie, type Service } from "./data";

export const MOODS: { id: Mood; label: string; emoji: string }[] = [
  { id: "happy", label: "Happy", emoji: "😄" }, { id: "sad", label: "Sad", emoji: "😢" },
  { id: "angry", label: "Angry", emoji: "😠" }, { id: "anxious", label: "Anxious", emoji: "😰" },
  { id: "excited", label: "Excited", emoji: "🤩" }, { id: "calm", label: "Calm", emoji: "😌" },
  { id: "romantic", label: "Romantic", emoji: "💕" }, { id: "nostalgic", label: "Nostalgic", emoji: "🕰️" },
  { id: "curious", label: "Curious", emoji: "🧐" },
];

/** Keyword lexicon used to detect mood from free text (replaces the article's fixed emotion→genre table). */
const LEXICON: Record<Mood, string[]> = {
  happy: ["happy", "great", "good", "joy", "fun", "laugh", "cheerful", "glad", "awesome"],
  sad: ["sad", "down", "cry", "lonely", "depressed", "heartbroken", "blue", "grief", "miss"],
  angry: ["angry", "mad", "furious", "annoyed", "rage", "frustrated", "pissed", "revenge"],
  anxious: ["anxious", "scared", "nervous", "afraid", "fear", "stressed", "worried", "tense"],
  excited: ["excited", "pumped", "hyped", "energetic", "thrill", "adrenaline", "bored"],
  calm: ["calm", "relaxed", "peaceful", "tired", "chill", "cozy", "quiet", "sleepy"],
  romantic: ["love", "romantic", "date", "crush", "valentine", "relationship"],
  nostalgic: ["nostalgic", "childhood", "remember", "old", "classic", "throwback"],
  curious: ["curious", "wonder", "mystery", "puzzle", "think", "mind", "smart"],
};

/** When the viewer wants to feel better ("lift"), map the current mood to target moods. */
const LIFT: Record<Mood, Mood[]> = {
  happy: ["happy", "excited"], sad: ["happy", "calm", "nostalgic"], angry: ["calm", "happy"],
  anxious: ["calm", "happy"], excited: ["excited"], calm: ["calm", "happy"],
  romantic: ["romantic"], nostalgic: ["nostalgic", "happy"], curious: ["curious"],
};

export type Intent = "match" | "lift";
export interface Rec { movie: Movie; score: number; match: number; why: string[] }

export function detectMoods(text: string): Mood[] {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  const hits = (Object.keys(LEXICON) as Mood[])
    .map((mood) => ({ mood, n: words.filter((w) => LEXICON[mood].some((k) => w.startsWith(k))).length }))
    .filter((h) => h.n > 0).sort((a, b) => b.n - a.n);
  return hits.slice(0, 3).map((h) => h.mood);
}

const vec = (m: Movie) => new Map<string, number>([...m.genres.map((g) => ["g:" + g, 1] as const), ...m.moods.map((x) => ["m:" + x, 1] as const)]);
function cosine(a: Map<string, number>, b: Map<string, number>) {
  let dot = 0; a.forEach((v, k) => { dot += v * (b.get(k) ?? 0); });
  return dot / (Math.sqrt(a.size * b.size) || 1);
}

export interface Query { moods?: Mood[]; intent?: Intent; services?: Service[]; liked?: string[]; limit?: number }

export function recommend({ moods = [], intent = "match", services = [], liked = [], limit = 24 }: Query): Rec[] {
  const targets = new Set<Mood>(intent === "lift" ? moods.flatMap((x) => LIFT[x]) : moods);
  const likedVecs = MOVIES.filter((x) => liked.includes(x.id)).map(vec);
  return MOVIES
    .filter((x) => !services.length || x.services.some((s) => services.includes(s)))
    .map((movie) => {
      const moodScore = targets.size ? movie.moods.filter((x) => targets.has(x)).length / Math.min(targets.size, movie.moods.length) : 0;
      const tasteScore = likedVecs.length ? Math.max(...likedVecs.map((v) => cosine(v, vec(movie)))) : 0;
      const quality = movie.rating / 10;
      const recency = Math.max(0, 1 - (2026 - movie.year) / 40);
      const score = targets.size ? 0.55 * moodScore + 0.2 * tasteScore + 0.2 * quality + 0.05 * recency : 0.2 * tasteScore + 0.7 * quality + 0.1 * recency;
      const why = [
        ...movie.moods.filter((x) => targets.has(x)).map((x) => `Fits a ${x} mood`),
        ...(tasteScore > 0.5 ? ["Similar to titles you saved"] : []),
        ...(movie.rating >= 8.3 ? ["Critically acclaimed"] : []),
      ];
      return { movie, score, match: Math.min(99, Math.round(score * 100)), why };
    })
    .filter((r) => !targets.size || r.score > 0.3)
    .sort((a, b) => b.score - a.score).slice(0, limit);
}

export function similar(id: string, limit = 8): Movie[] {
  const base = MOVIES.find((x) => x.id === id); if (!base) return [];
  const v = vec(base);
  return MOVIES.filter((x) => x.id !== id).map((x) => ({ x, s: cosine(v, vec(x)) })).sort((a, b) => b.s - a.s).slice(0, limit).map((r) => r.x);
}
