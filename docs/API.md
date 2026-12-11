# API

## POST /api/recommend
Request body (all fields optional):
```json
{ "text": "tired and stressed", "moods": ["calm"], "services": ["netflix","disney"], "intent": "lift", "liked": ["coco"], "similarTo": "inception" }
```
Response:
```json
{ "moods": ["calm","anxious"], "detected": ["anxious"], "intent": "lift",
  "results": [{ "movie": { "id": "...", "title": "..." }, "score": 0.81, "match": 81, "why": ["Fits a calm mood"] }],
  "similar": [] }
```
Errors: `400` invalid JSON, `429` more than 60 requests per minute per IP.

## GET /api/poster/{id}
Returns a poster image for a movie id: a redirect to a TMDB image (from `data/posters.json` or a live lookup when `TMDB_API_KEY` is set), otherwise a generated `image/svg+xml` poster. `404` for unknown ids.

## Python service (optional)
`POST /emotion/text` and `POST /emotion/face` (see `ml/emotion_api.py`). Run: `uvicorn emotion_api:app --port 8000` from `ml/`.
