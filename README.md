# MoodReel

Movie recommendations based on how you feel, across Netflix, Prime Video, Hulu, Disney+ and Paramount+.

Pick a mood or describe it in your own words ("tired after exams, want something cozy"), choose whether you want films that **match** your mood or **lift** it, and filter by the streaming services you have. MoodReel returns ranked picks with a match score, poster artwork and a short reason for each.

## Features

- **Search every movie:** search all of TMDB by title, see each result's genres, filter results by genre, and open full details with streaming availability
- **Mood input:** nine mood chips, plus free-text mood detection
- **Match or lift:** "Match my mood" finds films that fit how you feel; "Lift my mood" steers sad, angry or anxious moods toward uplifting or calming films
- **Streaming filters:** Netflix, Prime Video, Hulu, Disney+ and Paramount+, each with its own brand color
- **Personalization:** titles saved to My List (stored in your browser) improve future recommendations
- **More like this:** similar titles for any movie
- **Posters for every title:** real TMDB posters when configured, designed fallback posters otherwise
- **Streaming-style interface:** hero banner, scrolling rows, detail view, responsive layout, keyboard focus and reduced-motion support
- **API safeguards:** input validation and rate limiting
- **Optional Python service:** mood detection from text or a face photo
- **Tests:** unit tests for the recommender and poster generator

## Tech stack

| Layer | Technology |
|---|---|
| Frontend and API | Next.js 16 (App Router), React 19, TypeScript |
| Recommendation engine | TypeScript (`lib/recommender.ts`) |
| Posters | TMDB API, with generated SVG fallback |
| Optional emotion service | Python, FastAPI, VADER, DeepFace |
| Testing | Vitest |
| Hosting | Vercel |

## Getting started

Requirements: Node.js 20.9 or newer (Next.js 16).

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Other commands:

```bash
npm test          # run unit tests
npm run lint      # type check
npm run build     # production build
```

## How recommendations work

1. Your selected moods and any moods detected in your text are combined.
2. With **Lift my mood**, each mood is mapped to target moods (for example, sad maps to happy, calm and nostalgic).
3. Every movie is scored:
   - With a mood: `0.55 × mood match + 0.20 × taste similarity + 0.20 × rating + 0.05 × recency`
   - Without a mood: `0.70 × rating + 0.20 × taste similarity + 0.10 × recency`
4. Taste similarity is the cosine similarity between a movie's genre and mood tags and the titles you saved to My List.
5. Results are filtered by your chosen streaming services and sorted by score.

## Posters

Each movie's poster is served from `/api/poster/<id>` using the first option that works:

1. `data/posters.json`, which holds real TMDB poster paths
2. A live TMDB lookup, when `TMDB_API_KEY` is set
3. A generated poster in the movie's genre colors (no setup needed)

To download real posters once and ship them with the app:

1. Create a free account at [themoviedb.org](https://www.themoviedb.org) and request an API key under Settings, then API.
2. Copy your **API Read Access Token**.
3. Run the script from the project folder:

```bash
# macOS / Linux
TMDB_API_KEY=your_token node scripts/fetch-posters.mjs

# Windows PowerShell
$env:TMDB_API_KEY="your_token"; node scripts/fetch-posters.mjs
```

4. Commit the generated `data/posters.json` and redeploy.

The app shows TMDB's required notice: *This product uses the TMDB API but is not endorsed or certified by TMDB.*

## Searching all movies

Type a title in the search bar at the top. With `TMDB_API_KEY` set, the app searches TMDB's full catalogue and shows each result's poster, year and genres. Genre chips filter the results, and opening a movie loads its runtime and where it streams (Netflix, Prime Video, Hulu, Disney+ or Paramount+) in your `TMDB_REGION`.

- **1,000+ results:** results load 100 at a time, and the app keeps loading automatically until at least 1,000 movies are loaded or the results run out. After that, use **Load 100 more**.
- **Genre searches:** typing a genre name such as `horror`, `comedy` or `sci-fi` browses that genre by popularity, which returns thousands of movies.
- **Title searches:** these return every movie TMDB lists that matches the words you typed. A specific title like "Inception" has far fewer than 1,000 matches, so you will see only those. The page shows how many movies were found.
- TMDB serves at most 10,000 results for any one search.

Movies you save from search appear in My List. Without a key, search covers only the 33 built-in titles.

## Mood detection and the emotion service

Mood is detected in three ways:

1. **Chips:** you pick moods directly.
2. **Text:** a built-in keyword list reads your sentence. If it finds nothing, and `EMOTION_SERVICE_URL` is set, the Python service reads the sentiment of your text instead.
3. **Camera:** with the service set up, a **Detect from my face** button appears. It takes one photo, sends it through the app to the service, and returns a mood. MoodReel does not store the photo.

To enable it locally:

```bash
cd ml
pip install -r requirements.txt
pip install deepface opencv-python-headless numpy tf-keras   # only for face detection
uvicorn emotion_api:app --port 8000
```

Then add `EMOTION_SERVICE_URL=http://localhost:8000` to `.env.local` and restart `npm run dev`. For production, deploy the `ml/` folder to a host such as Render, Fly.io or Google Cloud Run, set `API_KEY` on that service, and set the same value as `EMOTION_SERVICE_KEY` in Vercel. Browsers only allow camera access on `https://` pages and on `localhost`.

## Deploy to Vercel

1. Push the project to GitHub.
2. In Vercel, choose **Add New**, then **Project**, and import the repository.
3. Add optional environment variables (see below).
4. Click **Deploy**, or run `npx vercel --prod` from the project folder.

## Environment variables

Copy `.env.example` to `.env.local` for local use. All variables are optional.

| Variable | Purpose |
|---|---|
| `TMDB_API_KEY` | Search all TMDB movies and look up posters live |
| `TMDB_REGION` | Country code for streaming availability, such as `US`, `GB` or `KE` (default `US`) |
| `EMOTION_SERVICE_URL` | Address of the Python emotion service (enables text fallback and the camera button) |
| `EMOTION_SERVICE_KEY` | Shared secret sent to the service; must match its `API_KEY` |

## API

### `POST /api/recommend`

```json
{
  "text": "tired and stressed",
  "moods": ["calm"],
  "services": ["netflix", "disney"],
  "intent": "lift",
  "liked": ["coco"],
  "similarTo": "inception"
}
```

All fields are optional. `intent` is `"match"` or `"lift"`. The response contains the final `moods`, the moods `detected` in your text, ranked `results` (each with a `match` percentage and reasons), and `similar` titles. Errors: `400` for invalid JSON and `429` after 60 requests per minute from one IP address.

### `GET /api/search?q=matrix&page=1`

Searches TMDB by title (minimum 2 characters), or browses a genre when `q` is a genre name. Each page holds up to 100 movies. Returns `{ source, mode, results, total, page, hasMore }`; each result has `id` (`tmdb-<number>`), `title`, `year`, `genres`, `rating`, `overview` and `poster`. Without `TMDB_API_KEY`, `source` is `"local"` and only the built-in catalogue is searched. Errors: `429` over 60 searches per minute, `502` if TMDB is unavailable.

### `GET /api/movie/{id}`

Returns `{ movie }` with full details for a built-in or `tmdb-<number>` movie, including `runtime` and the `services` that stream it in `TMDB_REGION`. Returns `404` for unknown ids.

### `GET /api/emotion/face` and `POST /api/emotion/face`

`GET` returns `{ enabled }`. `POST` takes multipart form data with an `image` file (JPEG, PNG or WebP, up to 3 MB) and returns `{ mood }`. Errors: `503` when the service is not configured, `429` over 10 attempts per minute, `502` if the service is down.

### `GET /api/poster/{id}`

Returns the poster image for a movie id (a redirect to a TMDB image, or a generated SVG). Returns `404` for unknown ids.

More detail is in `docs/API.md`.

## Optional Python emotion service

Located in `ml/`. It adds text sentiment and facial emotion detection.

```bash
cd ml
pip install -r requirements.txt
uvicorn emotion_api:app --port 8000
```

| Endpoint | Input | Output |
|---|---|---|
| `POST /emotion/text` | `{"text": "..."}` | Detected mood and sentiment scores |
| `POST /emotion/face` | Image file | Detected facial emotion as a mood |

Face detection also needs `deepface`, `opencv-python-headless` and `numpy`. Deploy the service to a host such as Render, Fly.io or Google Cloud Run, then set `EMOTION_SERVICE_URL`.

## Project structure

```
app/
  page.tsx                  Main interface
  globals.css               Styles
  api/recommend/route.ts    Recommendation API
  api/search/route.ts       Search all TMDB movies by name or genre
  api/emotion/face/route.ts Camera mood detection (forwards to the Python service)
  api/movie/[id]/route.ts   Movie details and streaming availability
  api/poster/[id]/route.ts  Poster images
lib/
  data.ts                   Movie catalogue and streaming services
  recommender.ts            Mood detection, scoring, similarity
  poster.ts                 Generated poster artwork
  tmdb.ts                   TMDB client, genre list, mappers
  emotion.ts                Client for the Python emotion service
  ratelimit.ts              In-memory rate limiter
data/posters.json           Real poster paths (filled by the script)
scripts/fetch-posters.mjs   One-time TMDB poster download
ml/                         Optional Python emotion service
tests/                      Unit tests
docs/                       Architecture and API notes
```

## Known limitations

- The built-in catalogue has 33 sample titles, and which service carries each one is illustrative. Searched TMDB movies show live availability for one region.
- Mood recommendations use the built-in catalogue only. Searched movies can be browsed and saved but do not feed the recommender yet.
- The Python service's text mood only returns happy, sad or calm. Facial detection needs heavy libraries, so host the service somewhere with enough memory (about 1 GB or more).
- The rate limiter keeps counts in memory on each serverless instance. Use a shared store such as Upstash Redis for strict limits.
- My List is saved in the browser only. There are no user accounts yet.

## Roadmap

- Import the full catalogue and live streaming availability from TMDB's watch-provider data into a database such as Postgres
- User accounts with saved lists and ratings
- A trained mood classifier based on movie descriptions and reviews
- Collaborative filtering once there is enough user activity
- Shared caching and rate limiting with Redis
- Error monitoring and analytics

## Credits

Movie images and data are provided by [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
