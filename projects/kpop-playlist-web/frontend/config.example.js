// Copy this file to config.js and enter your Spotify app Client ID.
// Client ID is public in a PKCE browser app. NEVER put a Client Secret here.
window.KPOP_CONFIG = {
  SPOTIFY_CLIENT_ID: "YOUR_SPOTIFY_CLIENT_ID",
  // Must exactly match a Redirect URI registered in Spotify Developer Dashboard.
  // Example for a GitHub Pages project: https://YOUR-USERNAME.github.io/YOUR-REPO/
  REDIRECT_URI: "https://YOUR-USERNAME.github.io/YOUR-REPO/",
  // Replace with your deployed Flask API URL, with no trailing slash.
  API_BASE_URL: "https://YOUR-BACKEND.onrender.com"
};
