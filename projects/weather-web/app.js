const form = document.querySelector('#search-form');
const cityInput = document.querySelector('#city');
const button = document.querySelector('#search-button');
const status = document.querySelector('#status');
const card = document.querySelector('#weather-card');
const dialog = document.querySelector('#key-dialog');
const keyInput = document.querySelector('#api-key');
let apiKey = localStorage.getItem('littleWeatherApiKey') || '';

function showKeyDialog() {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else status.textContent = 'Your browser needs dialog support to add an API key.';
}

document.querySelector('#key-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const nextKey = keyInput.value.trim();
  if (!nextKey) return;
  apiKey = nextKey;
  localStorage.setItem('littleWeatherApiKey', apiKey);
  dialog.close();
  status.textContent = 'Key saved in this browser. Search for a city.';
});

document.querySelector('.top-note').addEventListener('click', showKeyDialog);
document.querySelector('.top-note').setAttribute('role', 'button');
document.querySelector('.top-note').setAttribute('tabindex', '0');
document.querySelector('.top-note').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') showKeyDialog();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  if (!apiKey) {
    status.textContent = 'Add your OpenWeatherMap key to get live weather.';
    keyInput.value = '';
    showKeyDialog();
    return;
  }
  button.disabled = true;
  button.innerHTML = 'One moment…';
  status.textContent = 'Taking a look outside…';
  try {
    const url = new URL('https://api.openweathermap.org/data/2.5/weather');
    url.search = new URLSearchParams({ q: city, appid: apiKey, units: 'metric' });
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'City not found');

    const temp = Number(data.main.temp);
    const humidity = Number(data.main.humidity);
    const wind = Number(data.wind?.speed ?? 0);
    const pressure = Number(data.main.pressure);
    // Simple, transparent local rule of thumb for the demo forecast.
    const rainy = humidity >= 78 || (humidity >= 68 && temp < 29);
    document.querySelector('#place').textContent = (data.name || city).toUpperCase();
    document.querySelector('#condition').textContent = data.weather?.[0]?.description || 'Current conditions';
    document.querySelector('#temperature').innerHTML = `${Math.round(temp)}<span>°</span>`;
    document.querySelector('#humidity').innerHTML = `${humidity}<small>%</small>`;
    document.querySelector('#wind').innerHTML = `${wind.toFixed(1)}<small>m/s</small>`;
    document.querySelector('#pressure').innerHTML = `${pressure}<small>hPa</small>`;
    document.querySelector('#outlook').textContent = rainy ? 'Rainy skies ahead' : 'Sunny skies ahead';
    card.classList.toggle('rainy', rainy);
    card.classList.toggle('sunny', !rainy);
    status.textContent = `Here's the weather in ${data.name || city}.`;
  } catch (error) {
    status.textContent = error.message.toLowerCase().includes('city')
      ? "Couldn't find that city. Try another one?"
      : 'Could not load weather. Check your connection and API key.';
  } finally {
    button.disabled = false;
    button.innerHTML = 'Check weather <span aria-hidden="true">→</span>';
  }
});
