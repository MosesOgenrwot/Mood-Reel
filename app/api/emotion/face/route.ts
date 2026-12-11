import { NextResponse } from "next/server";
import { emotionEnabled, remoteFaceMood } from "@/lib/emotion";
import { limited } from "@/lib/ratelimit";

const TYPES = ["image/jpeg", "image/png", "image/webp"], MAX_BYTES = 3 * 1024 * 1024;

/** GET tells the UI whether face mood detection is available. */
export async function GET() { return NextResponse.json({ enabled: emotionEnabled() }); }

/** POST multipart form with an "image" file. The photo is forwarded to the emotion service and never stored. */
export async function POST(req: Request) {
  if (!emotionEnabled()) return NextResponse.json({ error: "Face mood detection is not set up. Set EMOTION_SERVICE_URL to enable it." }, { status: 503 });
  if (limited(req, "face", 10)) return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  let file: FormDataEntryValue | null;
  try { file = (await req.formData()).get("image"); } catch { return NextResponse.json({ error: "Send the photo as form data." }, { status: 400 }); }
  if (!(file instanceof File) || !TYPES.includes(file.type)) return NextResponse.json({ error: "Send a JPEG, PNG or WebP image." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is too large. The limit is 3 MB." }, { status: 413 });
  try {
    const mood = await remoteFaceMood(file);
    return mood ? NextResponse.json({ mood }) : NextResponse.json({ error: "No mood could be read from that photo." }, { status: 422 });
  } catch { return NextResponse.json({ error: "The emotion service is unavailable. Try again later." }, { status: 502 }); }
}
