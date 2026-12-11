# Architecture

```
Browser (Next.js client)  --POST /api/recommend-->  Route handler (Vercel serverless)
   |  /api/search and /api/movie/{id} --> TMDB (all movies, genres, streaming availability)
   |  My List in localStorage                          |-- validate + rate limit
   |                                                   |-- detectMoods(text)  (lexicon)
   |                                                   '-- recommend() / similar()  (lib/recommender.ts)
   '-- /api/poster --> TMDB (optional)         Optional: ml/emotion_api.py (VADER text, DeepFace face)
```

## Scoring
With a mood: `0.55*moodMatch + 0.20*tasteSimilarity + 0.20*rating + 0.05*recency`.
Without one: `0.7*rating + 0.2*tasteSimilarity + 0.1*recency`.
- **moodMatch**: share of the target moods a movie carries. "Lift" first maps the user's mood to target moods (sad to happy, calm, nostalgic).
- **tasteSimilarity**: max cosine similarity between a movie's genre and mood vector and each saved title.

## Going to production
1. **Catalogue**: import from TMDB (`/discover/movie`, `/movie/{id}/watch/providers`) into Postgres (Neon or Supabase) and replace `MOVIES`.
2. **Moods**: train a multi-label classifier on overviews and reviews; store embeddings in pgvector.
3. **Users**: add auth (NextAuth) and persist My List and ratings; add collaborative filtering once you have interactions.
4. **Rate limiting and caching**: Upstash Redis; cache recommendations per query for 5 minutes.
5. **Observability**: Vercel Analytics plus Sentry; log recommendation click-through rate.
6. **Emotion service**: containerise `ml/` and deploy to Cloud Run or Fly.io, then set `EMOTION_SERVICE_URL`.
