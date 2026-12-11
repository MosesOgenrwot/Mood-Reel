import { NextResponse } from "next/server";
import { MOODS, detectMoods, recommend, similar, type Intent } from "@/lib/recommender";
import { SERVICES, type Mood, type Service } from "@/lib/data";
import { remoteTextMood } from "@/lib/emotion";
import { limited } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (limited(req, "recommend", 60)) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Send a JSON body." }, { status: 400 }); }
  const text = typeof body.text === "string" ? body.text.slice(0, 500) : "";
  const picked = (Array.isArray(body.moods) ? body.moods : []).filter((m: string) => MOODS.some((x) => x.id === m)) as Mood[];
  // Keywords first (fast, specific); ask the Python emotion service only when no keyword matched.
  let detected = detectMoods(text), detectedBy = "keywords";
  if (!detected.length && text.trim().length > 2) { const m = await remoteTextMood(text); if (m) { detected = [m]; detectedBy = "service"; } }
  const moods = [...new Set([...picked, ...detected])] as Mood[];
  const services = (Array.isArray(body.services) ? body.services : []).filter((s: string) => s in SERVICES) as Service[];
  const liked = (Array.isArray(body.liked) ? body.liked : []).filter((s: unknown) => typeof s === "string").slice(0, 50) as string[];
  const intent: Intent = body.intent === "lift" ? "lift" : "match";
  const results = recommend({ moods, intent, services, liked });
  const more = body.similarTo ? similar(String(body.similarTo)) : [];
  return NextResponse.json({ moods, detected, detectedBy, intent, results, similar: more });
}
