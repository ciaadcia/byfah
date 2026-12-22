(() => {
  const config = window.KPOP_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const state = { tracks: [], selected: new Set(), accessToken: null, tokenExpiresAt: 0 };
  const authChannel = 'BroadcastChannel' in window ? new BroadcastChannel('kpop-spotify-auth') : null;
  const scopes = ['user-read-private', 'playlist-modify-private', 'playlist-modify-public'].join(' ');
  const fallbackCover = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#211b2b"/><text x="40" y="49" text-anchor="middle" font-size="32" fill="#8dceff">♫</text></svg>');

  function setStatus(message, target = 'status') { $(target).textContent = message; }
  function setBusy(button, busy, label) { button.disabled = busy; if (label) button.textContent = label; }
  function requireConfig() {
    if (!config.SPOTIFY_CLIENT_ID || config.SPOTIFY_CLIENT_ID.includes('YOUR_')) throw new Error('Add your Spotify Client ID in frontend/config.js first.');
    if (!config.REDIRECT_URI || config.REDIRECT_URI.includes('YOUR-')) throw new Error('Set the exact GitHub Pages Redirect URI in frontend/config.js.');
    if (!config.API_BASE_URL || config.API_BASE_URL.includes('YOUR-')) throw new Error('Set your deployed Flask API URL in frontend/config.js.');
  }

  async function apiRecommend() {
    const response = await fetch(`${config.API_BASE_URL}/api/recommend`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood: $('mood').value, activity: $('activity').value, time: $('time').value, limit: Number($('songCount').value) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Recommendation service failed.');
    return data;
  }

  async function findTracks(data, limit) {
    const artists = [...data.preferred_artists, ...data.random_artists];
    const response = await fetch(`${config.API_BASE_URL}/api/tracks`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artists, limit })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Spotify search failed.');
    return result.tracks || [];
  }

  function renderTracks() {
    $('trackList').replaceChildren();
    state.tracks.forEach((track, index) => {
      const row = document.createElement('article'); row.className = 'track';
      const image = document.createElement('img'); image.className = 'cover'; image.alt = ''; image.src = track.album?.images?.[2]?.url || track.album?.images?.[0]?.url || fallbackCover;
      const info = document.createElement('div'); info.className = 'track-info';
      const name = document.createElement('div'); name.className = 'track-name'; name.textContent = track.name;
      const meta = document.createElement('div'); meta.className = 'track-meta'; meta.textContent = `${track.artists.map(a => a.name).join(', ')} · ${track.album?.name || 'Single'}`;
      info.append(name, meta);
      const side = document.createElement('div'); side.style.display = 'flex'; side.style.alignItems = 'center'; side.style.gap = '12px';
      const link = document.createElement('a'); link.className = 'track-link'; link.href = track.external_urls?.spotify || '#'; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'OPEN ↗';
      const checkbox = document.createElement('input'); checkbox.className = 'track-select'; checkbox.type = 'checkbox'; checkbox.checked = state.selected.has(track.id); checkbox.setAttribute('aria-label', `Select ${track.name}`);
      checkbox.addEventListener('change', () => { checkbox.checked ? state.selected.add(track.id) : state.selected.delete(track.id); updateSelected(); });
      side.append(link, checkbox); row.append(image, info, side); $('trackList').append(row);
    });
    $('resultCount').textContent = `${state.tracks.length} tracks`;
    updateSelected();
  }

  function updateSelected() {
    $('selectedCount').textContent = `${state.selected.size} selected`;
    $('connectBtn').disabled = state.selected.size < 5 || state.selected.size > 20;
  }

  async function recommend() {
    const button = $('findBtn'); button.disabled = true; button.textContent = 'FINDING YOUR MUSIC…';
    setStatus('The ML model is finding your music style…');
    try {
      requireConfig();
      const data = await apiRecommend();
      setStatus('Searching Spotify for tracks…');
      state.tracks = await findTracks(data, Number($('songCount').value)); state.selected.clear();
      $('prediction').textContent = `Predicted K-Pop style: ${data.category}`;
      $('resultsSection').hidden = false; renderTracks();
      setStatus(state.tracks.length ? 'Your recommendations are ready. Pick at least 5 tracks to create a playlist.' : 'No tracks were returned. Try again.');
    } catch (error) { setStatus(error.message); }
    finally { button.disabled = false; button.innerHTML = 'FIND MY MUSIC <span>↗</span>'; }
  }

  function base64url(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  async function sha256(text) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); }
  function randomString(length = 64) { const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'; const values = crypto.getRandomValues(new Uint8Array(length)); return Array.from(values, v => chars[v % chars.length]).join(''); }

  async function connectSpotify() {
    try {
      requireConfig();
      // Store PKCE state before opening the tab; the new tab receives a copy of this sessionStorage.
      const verifier = randomString(); const stateValue = randomString(32);
      if (state.pendingRecommendation) sessionStorage.setItem('kpop_pending_recommendation', JSON.stringify(state.pendingRecommendation));
      sessionStorage.setItem('spotify_code_verifier', verifier); sessionStorage.setItem('spotify_oauth_state', stateValue);
      // Open the authorization flow in a separate tab so it also works when embedded in an iframe.
      const authWindow = window.open('about:blank', '_blank');
      if (!authWindow) throw new Error('Please allow pop-ups for this site to connect Spotify.');
      const challenge = base64url(await sha256(verifier));
      const params = new URLSearchParams({ client_id: config.SPOTIFY_CLIENT_ID, response_type: 'code', redirect_uri: config.REDIRECT_URI, scope: scopes, code_challenge_method: 'S256', code_challenge: challenge, state: stateValue, show_dialog: 'true' });
      authWindow.location = `https://accounts.spotify.com/authorize?${params}`;
    } catch (error) { setStatus(error.message, 'spotifyStatus'); }
  }

  async function handleCallback() {
    const params = new URLSearchParams(window.location.search); const code = params.get('code');
    if (params.get('error')) { setStatus(`Spotify authorization was not completed: ${params.get('error')}`, 'spotifyStatus'); history.replaceState({}, '', window.location.pathname); return; }
    if (!code) return;
    try {
      requireConfig();
      if (params.get('state') !== sessionStorage.getItem('spotify_oauth_state')) throw new Error('Spotify sign-in could not be verified. Please connect again.');
      const verifier = sessionStorage.getItem('spotify_code_verifier');
      const response = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: config.SPOTIFY_CLIENT_ID, grant_type: 'authorization_code', code, redirect_uri: config.REDIRECT_URI, code_verifier: verifier }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error_description || 'Could not connect to Spotify.');
      state.accessToken = data.access_token; state.tokenExpiresAt = Date.now() + data.expires_in * 1000;
      sessionStorage.removeItem('spotify_code_verifier'); sessionStorage.removeItem('spotify_oauth_state');
      history.replaceState({}, '', window.location.pathname);
      if (authChannel) authChannel.postMessage({ type: 'kpop-spotify-connected', accessToken: data.access_token });
      if (window.opener) window.opener.postMessage({ type: 'kpop-spotify-connected', accessToken: data.access_token }, window.location.origin);
      if (window.opener || authChannel) { window.close(); return; }
      setStatus('Spotify connected. You can now create your playlist.', 'spotifyStatus');
      $('connectBtn').textContent = 'CREATE SPOTIFY PLAYLIST';
    } catch (error) { setStatus(error.message, 'spotifyStatus'); }
  }

  async function createPlaylist() {
    try {
      if (!state.accessToken) throw new Error('Connect your Spotify account first.');
      const chosen = state.tracks.filter(track => state.selected.has(track.id));
      if (chosen.length < 5 || chosen.length > 20) throw new Error('Select between 5 and 20 tracks.');
      const name = $('playlistName').value.trim(); if (!name) throw new Error('Enter a playlist name.');
      const button = $('connectBtn'); button.disabled = true; button.textContent = 'CREATING PLAYLIST…';
      const createResponse = await fetch('https://api.spotify.com/v1/me/playlists', { method: 'POST', headers: { Authorization: `Bearer ${state.accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ name, description: `Made with K-Pop Finder · Mood: ${$('mood').value} | Activity: ${$('activity').value} | Time: ${$('time').value}`, public: $('publicPlaylist').checked }) });
      const playlist = await createResponse.json(); if (!createResponse.ok) throw new Error(playlist.error?.message || 'Spotify could not create the playlist.');
      const addResponse = await fetch(`https://api.spotify.com/v1/playlists/${playlist.id}/items`, { method: 'POST', headers: { Authorization: `Bearer ${state.accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ uris: chosen.map(track => track.uri) }) });
      if (!addResponse.ok) { const problem = await addResponse.json(); throw new Error(problem.error?.message || 'Playlist was created, but adding tracks failed. Open Spotify to check it.'); }
      setStatus(`Playlist “${name}” created with ${chosen.length} tracks!`, 'spotifyStatus');
      if (playlist.external_urls?.spotify) window.location.assign(playlist.external_urls.spotify);
    } catch (error) { setStatus(error.message, 'spotifyStatus'); }
    finally { $('connectBtn').disabled = state.selected.size < 5 || state.selected.size > 20; $('connectBtn').textContent = 'CREATE SPOTIFY PLAYLIST'; }
  }

  async function loadProfile() {
    try {
      const response = await fetch('https://api.spotify.com/v1/me', { headers: { Authorization: `Bearer ${state.accessToken}` } });
      const profile = await response.json();
      if (!response.ok) throw new Error(profile.error?.message || 'Could not load Spotify profile.');
      $('profileName').textContent = profile.display_name || profile.id || 'Spotify user';
      $('profileName').href = profile.external_urls?.spotify || '#';
      $('profileName').target = '_blank';
      $('profileName').rel = 'noopener noreferrer';
      $('profileStatus').textContent = 'Connected to Spotify';
      if (profile.images?.[0]?.url) {
        $('profileImage').src = profile.images[0].url;
        $('profileImage').hidden = false;
        $('profileFallback').hidden = true;
      }
      $('accountBtn').hidden = true;
      $('logoutBtn').hidden = false;
      $('connectedPill').hidden = false;
      $('connectBtn').textContent = 'CREATE SPOTIFY PLAYLIST';
      setStatus('Spotify connected. Your profile is shown in the sidebar.', 'spotifyStatus');
    } catch (error) {
      $('profileName').textContent = 'Spotify connected';
      $('profileStatus').textContent = error.message;
      $('accountBtn').hidden = false;
      $('logoutBtn').hidden = false;
      $('connectedPill').hidden = false;
    }
  }

  function logoutSpotify() {
    state.accessToken = null;
    state.tokenExpiresAt = 0;
    $('profileName').textContent = 'Not connected';
    $('profileName').removeAttribute('href');
    $('profileName').removeAttribute('target');
    $('profileStatus').textContent = 'Connect Spotify to create playlists in your account.';
    $('profileImage').removeAttribute('src');
    $('profileImage').hidden = true;
    $('profileFallback').hidden = false;
    $('accountBtn').hidden = false;
    $('logoutBtn').hidden = true;
    $('connectedPill').hidden = true;
    $('connectBtn').textContent = 'CONNECT ACCOUNT';
    setStatus('Signed out. Connect again to use another Spotify account.', 'spotifyStatus');
    window.open('https://accounts.spotify.com/logout', '_blank', 'noopener');
    updateSelected();
  }

  $('findBtn').addEventListener('click', recommend);
  $('accountBtn').addEventListener('click', connectSpotify);
  $('logoutBtn').addEventListener('click', logoutSpotify);
  $('connectBtn').addEventListener('click', () => { if (state.accessToken) createPlaylist(); else connectSpotify(); });
  function onSpotifyConnected(message) {
    if (message?.type !== 'kpop-spotify-connected' || !message.accessToken || state.accessToken) return;
    state.accessToken = message.accessToken;
    loadProfile();
  }
  if (authChannel) authChannel.addEventListener('message', (event) => onSpotifyConnected(event.data));
  window.addEventListener('message', (event) => {
    if (event.origin === window.location.origin) onSpotifyConnected(event.data);
  });
  handleCallback();
})();
