"""Optional emotion microservice (FastAPI). Deploy on Render/Fly/Cloud Run, then set EMOTION_SERVICE_URL.
POST /emotion/text   {"text": "..."}       -> VADER-based mood scores
POST /emotion/face   multipart image file   -> dominant facial emotion (DeepFace, optional)"""
import os
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from pydantic import BaseModel
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

app = FastAPI(title="MoodReel emotion service")
vader = SentimentIntensityAnalyzer()
FACE_TO_MOOD = {"happy": "happy", "sad": "sad", "angry": "angry", "fear": "anxious", "surprise": "excited", "neutral": "calm", "disgust": "angry"}

class Text(BaseModel): text: str

def auth(x_api_key: str | None = Header(default=None)):
    """If the API_KEY environment variable is set, callers must send it in the x-api-key header."""
    key = os.getenv("API_KEY")
    if key and x_api_key != key: raise HTTPException(status_code=401, detail="Invalid API key")

@app.get("/health")
def health(): return {"ok": True}

@app.post("/emotion/text", dependencies=[Depends(auth)])
def text_emotion(body: Text):
    s = vader.polarity_scores(body.text[:500])
    mood = "happy" if s["compound"] > 0.35 else "sad" if s["compound"] < -0.35 else "calm"
    return {"mood": mood, "scores": s}

@app.post("/emotion/face", dependencies=[Depends(auth)])
async def face_emotion(file: UploadFile = File(...)):
    import numpy as np, cv2
    from deepface import DeepFace  # heavy dependency, imported lazily
    img = cv2.imdecode(np.frombuffer(await file.read(), np.uint8), cv2.IMREAD_COLOR)
    res = DeepFace.analyze(img, actions=["emotion"], enforce_detection=False)[0]
    return {"mood": FACE_TO_MOOD.get(res["dominant_emotion"], "calm"), "raw": res["emotion"]}
