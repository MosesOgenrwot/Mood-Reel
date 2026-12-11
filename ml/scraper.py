"""Learning example: scrape IMDb titles per genre.
Check IMDb's terms before scraping at scale; prefer the TMDB API for production data."""
import re, sys, requests
from bs4 import BeautifulSoup

EMOTION_GENRE = {"sad": "drama", "angry": "action", "happy": "comedy", "fear": "horror", "anticipation": "thriller", "trust": "crime"}
HEADERS = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) MoodReelResearch/1.0"}

def titles_for(emotion: str, limit: int = 10) -> list[str]:
    genre = EMOTION_GENRE.get(emotion.lower())
    if not genre: return []
    r = requests.get(f"https://www.imdb.com/search/title/?title_type=feature&genres={genre}", headers=HEADERS, timeout=15)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "lxml")
    seen, out = set(), []
    for a in soup.find_all("a", href=re.compile(r"/title/tt\d+/")):
        t = a.get_text(strip=True)
        if t and t not in seen and not t.isdigit(): seen.add(t); out.append(t)
    return out[:limit]

if __name__ == "__main__":
    print("\n".join(titles_for(sys.argv[1] if len(sys.argv) > 1 else "happy")))
