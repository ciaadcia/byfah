// Copy this file to config.js and enter your Spotify app Client ID.
// Client ID is public in a PKCE browser app. NEVER put a Client Secret here.
window.KPOP_CONFIG = {
  SPOTIFY_CLIENT_ID: "1e55cc2ffb3a46f99993a72847874131",
  // Must exactly match a Redirect URI registered in Spotify Developer Dashboard.
  // Example for a GitHub Pages project: https://YOUR-USERNAME.github.io/YOUR-REPO/
  REDIRECT_URI: "http://127.0.0.1:8888/callback",
  // Replace with your deployed Flask API URL, with no trailing slash.
  API_BASE_URL: "http://127.0.0.1:5000"
};
