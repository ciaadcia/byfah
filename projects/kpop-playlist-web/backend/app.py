import os
import random
import time
import requests
from requests.auth import HTTPBasicAuth
from flask import Flask, jsonify, request
from flask_cors import CORS
from ml.model import predict_category, get_recommended_artists
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
SPOTIFY_CLIENT_ID = os.getenv("SPOTIFY_CLIENT_ID")
SPOTIFY_CLIENT_SECRET = os.getenv("SPOTIFY_CLIENT_SECRET")
spotify_token = None
spotify_token_expires_at = 0
allowed_origins = os.getenv("FRONTEND_ORIGIN", "*")
CORS(app, resources={r"/api/*": {"origins": allowed_origins.split(",") if allowed_origins != "*" else "*"}})

RANDOM_ARTISTS = [
    "SEVENTEEN", "ENHYPEN", "NMIXX", "LE SSERAFIM", "aespa", "IVE",
    "Red Velvet", "TWICE", "NCT", "RIIZE", "BOYNEXTDOOR", "ZEROBASEONE",
    "STAYC", "fromis_9", "BABYMONSTER", "Stray Kids", "P1Harmony",
    "TREASURE", "PURPLE KISS", "BTOB"
]

VALID_MOODS = {"Happy", "Sad", "Calm", "Energetic", "Romantic"}
VALID_ACTIVITIES = {"Workout", "Study", "Relax", "Party"}
VALID_TIMES = {"Morning", "Afternoon", "Evening", "Night"}

@app.get("/")
def home():
    return jsonify({"name": "K-Pop Playlist Finder API", "status": "ok"})

@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


def get_catalog_token():
    global spotify_token, spotify_token_expires_at
    if spotify_token and time.time() < spotify_token_expires_at - 60:
        return spotify_token
    if not SPOTIFY_CLIENT_ID or not SPOTIFY_CLIENT_SECRET:
        raise RuntimeError("Spotify catalog credentials are not configured on the backend.")
    response = requests.post(
        "https://accounts.spotify.com/api/token",
        data={"grant_type": "client_credentials"},
        auth=HTTPBasicAuth(SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET),
        timeout=20
    )
    if response.status_code != 200:
        raise RuntimeError("Spotify could not issue a catalog access token.")
    data = response.json()
    spotify_token = data["access_token"]
    spotify_token_expires_at = time.time() + data.get("expires_in", 3600)
    return spotify_token

@app.post("/api/tracks")
def search_recommended_tracks():
    payload = request.get_json(silent=True) or {}
    artists = payload.get("artists", [])
    try:
        limit = int(payload.get("limit", 10))
    except (TypeError, ValueError):
        return jsonify({"error": "Song count must be a number."}), 400
    if not isinstance(artists, list) or not artists or len(artists) > 40 or not all(isinstance(a, str) for a in artists):
        return jsonify({"error": "A valid artist list is required."}), 400
    if not 5 <= limit <= 20:
        return jsonify({"error": "Song count must be between 5 and 20."}), 400
    try:
        token = get_catalog_token()
        tracks = []
        seen = set()
        for artist in artists:
            if len(tracks) >= limit:
                break
            response = requests.get(
                "https://api.spotify.com/v1/search",
                headers={"Authorization": f"Bearer {token}"},
                params={"q": f'artist:"{artist}"', "type": "track", "limit": 10, "market": "ID"},
                timeout=20
            )
            if response.status_code == 429:
                return jsonify({"error": "Spotify is temporarily rate-limiting requests. Please wait and try again."}), 429
            if response.status_code != 200:
                continue
            for track in response.json().get("tracks", {}).get("items", []):
                track_id = track.get("id")
                if not track_id or track_id in seen:
                    continue
                seen.add(track_id)
                tracks.append(track)
        random.shuffle(tracks)
        return jsonify({"tracks": tracks[:limit]})
    except RuntimeError as error:
        return jsonify({"error": str(error)}), 503
    except requests.RequestException:
        return jsonify({"error": "Could not reach Spotify right now. Please try again."}), 502

@app.post("/api/recommend")
def recommend():
    payload = request.get_json(silent=True) or {}
    mood = payload.get("mood")
    activity = payload.get("activity")
    time_of_day = payload.get("time")
    limit = payload.get("limit", 10)

    if mood not in VALID_MOODS or activity not in VALID_ACTIVITIES or time_of_day not in VALID_TIMES:
        return jsonify({"error": "Please choose a valid mood, activity, and time."}), 400
    try:
        limit = int(limit)
    except (TypeError, ValueError):
        return jsonify({"error": "Song count must be a number."}), 400
    if not 5 <= limit <= 20:
        return jsonify({"error": "Song count must be between 5 and 20."}), 400

    category = predict_category(mood, activity, time_of_day)
    preferred = get_recommended_artists(category)
    random_artists = RANDOM_ARTISTS.copy()
    random.shuffle(preferred)
    random.shuffle(random_artists)
    return jsonify({
        "category": category,
        "preferred_artists": preferred,
        "random_artists": random_artists,
        "limit": limit
    })

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
