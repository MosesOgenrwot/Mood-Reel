import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "MoodReel: movies for how you feel", description: "Emotion-based movie recommendations across Netflix, Prime Video, Hulu, Disney+ and Paramount+." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
