# K-Pop Playlist Finder — Web Edition

Migrated from the supplied PyQt desktop project into a GitHub Pages frontend and Flask ML API.

## Project layout

- `frontend/` — static HTML/CSS/JavaScript app for GitHub Pages.
- `backend/` — Flask API and the original Decision Tree model.

The browser uses Spotify Authorization Code with PKCE. The Spotify authorization flow opens in a separate tab so it can also be launched from an embedded iframe. **No Spotify Client Secret belongs in this project or in GitHub.** The backend predicts the music category and searches Spotify using Client Credentials stored only as Render environment variables. Visitors can try recommendations without signing in; they connect Spotify only when creating a playlist.

## 1. Spotify Developer setup

1. Create/open an app in the Spotify Developer Dashboard.
2. Copy its Client ID.
3. Add the exact GitHub Pages URL as a Redirect URI. Example: `https://YOUR-USERNAME.github.io/YOUR-REPO/`.
4. Save the settings.
5. Note: Spotify Development Mode is limited. The developer account needs Premium and only up to five allowlisted Spotify users can authorize the app. Each tester must be added in the app's user management/allowlist. This is Spotify's restriction, not a limitation in this code.

## 2. Deploy backend to Render

1. Push this project to a GitHub repository.
2. In Render, create a new **Web Service** from that repository.
3. Set Root Directory to `backend`.
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app`
6. Add environment variable `FRONTEND_ORIGIN` with your exact GitHub Pages origin, e.g. `https://YOUR-USERNAME.github.io` (no repo path).
7. Add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` as Render environment variables. Use the credentials from your Spotify Developer app. Never put the Client Secret in `frontend/config.js` or commit it to GitHub.
8. Deploy and copy the service URL, e.g. `https://your-service.onrender.com`.

The root-level `render.yaml` includes `rootDir: backend` and can be used as a Blueprint starting point. If creating the service manually, set Root Directory to `backend`.

## 3. Configure frontend

1. Copy `frontend/config.example.js` to `frontend/config.js`.
2. Fill in `SPOTIFY_CLIENT_ID`, `REDIRECT_URI`, and `API_BASE_URL`.
3. `config.js` is safe to publish because it contains only a public Client ID and public URLs. Never put a Spotify Client Secret in it.
4. Enable GitHub Pages for the repository, using the folder/branch where `frontend/` is published. Easiest: publish the frontend folder from a dedicated `gh-pages` branch or copy its contents to the repository root (keeping `config.js`).

## 4. Embed in portfolio

After GitHub Pages is live, add this to the portfolio project detail page:

```html
<iframe
  src="https://YOUR-USERNAME.github.io/YOUR-REPO/"
  title="K-Pop Playlist Finder"
  loading="lazy"
  style="width:100%; min-height:900px; border:0; border-radius:18px;"
  allow="clipboard-write"
></iframe>
```

If your portfolio and app are on the same domain, you can also link to the app directly instead of using an iframe.

## 5. Run backend locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

The API runs at `http://127.0.0.1:5000`. For local frontend testing, set `API_BASE_URL` in `config.js` to that URL and set the Redirect URI in Spotify to the local frontend URL you use.

## Important behavior and limitations

- The model is trained from the same 29-row dataset in the original `ml/model.py`.
- The model predicts the category; the original preferred-artist lists are used to search Spotify.
- The backend searches Spotify using the Client Credentials flow. Spotify Search returns at most 10 tracks per artist query. Results are deduplicated and shuffled before the selected song count is shown.
- Spotify playlist creation uses `POST /me/playlists`; adding tracks uses the current `POST /playlists/{id}/items` endpoint.
- Spotify may return authorization, endpoint-access, rate-limit, or quota errors depending on the app's Development Mode access and current Spotify policy.
- A free Render instance may sleep when idle, so the first request after inactivity can take longer.
