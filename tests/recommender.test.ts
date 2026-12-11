import { describe, expect, it } from "vitest";
import { detectMoods, recommend, similar } from "../lib/recommender";

describe("recommender", () => {
  it("detects moods from free text", () => { expect(detectMoods("I feel so lonely and sad tonight")).toContain("sad"); });
  it("lifts a sad mood toward uplifting titles", () => {
    const r = recommend({ moods: ["sad"], intent: "lift" });
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].movie.moods.some((m) => ["happy", "calm", "nostalgic"].includes(m))).toBe(true);
  });
  it("filters by streaming service", () => {
    expect(recommend({ services: ["disney"] }).every((r) => r.movie.services.includes("disney"))).toBe(true);
  });
  it("returns similar titles without the source movie", () => {
    const s = similar("coco"); expect(s.length).toBe(8); expect(s.find((m) => m.id === "coco")).toBeUndefined();
  });
});

import { posterSvg } from "../lib/poster";
import { MOVIES } from "../lib/data";
describe("posters", () => {
  it("generates a valid SVG poster for every movie", () => {
    for (const m of MOVIES) { const s = posterSvg(m); expect(s.startsWith("<svg")).toBe(true); expect(s).toContain(m.year.toString()); }
  });
});

import { toMovie } from "../lib/tmdb";
describe("tmdb mapping", () => {
  it("maps search results with genre ids to a Movie", () => {
    const m = toMovie({ id: 603, title: "The Matrix", release_date: "1999-03-30", vote_average: 8.2, genre_ids: [28, 878], overview: "x", poster_path: "/a.jpg" });
    expect(m.id).toBe("tmdb-603"); expect(m.year).toBe(1999); expect(m.genres).toEqual(["Action", "Sci-Fi"]); expect(m.poster).toBe("/a.jpg");
  });
  it("maps detail responses with genre objects", () => {
    expect(toMovie({ id: 1, title: "T", genres: [{ id: 35, name: "Comedy" }], runtime: 90 }).genres).toEqual(["Comedy"]);
  });
});

import { genreFor, pagesFor } from "../lib/tmdb";
import { remoteTextMood } from "../lib/emotion";
import { vi } from "vitest";
describe("search helpers", () => {
  it("recognises genre names and aliases", () => { expect(genreFor("Horror")).toBe(27); expect(genreFor("sci-fi")).toBe(878); expect(genreFor("science fiction")).toBe(878); expect(genreFor("matrix")).toBeNull(); });
  it("maps our pages to TMDB pages and respects the 500 page cap", () => {
    expect(pagesFor(1)).toEqual([1, 2, 3, 4, 5]); expect(pagesFor(3)).toEqual([11, 12, 13, 14, 15]);
    expect(pagesFor(100)).toEqual([496, 497, 498, 499, 500]); expect(pagesFor(101)).toEqual([]);
  });
});
describe("emotion service", () => {
  it("returns null when no service is configured", async () => { delete process.env.EMOTION_SERVICE_URL; expect(await remoteTextMood("hello")).toBeNull(); });
  it("returns a valid mood from the service and rejects unknown ones", async () => {
    process.env.EMOTION_SERVICE_URL = "http://x";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ mood: "sad" }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ mood: "bogus" }) }));
    expect(await remoteTextMood("rough day")).toBe("sad"); expect(await remoteTextMood("again")).toBeNull();
    vi.unstubAllGlobals(); delete process.env.EMOTION_SERVICE_URL;
  });
});
