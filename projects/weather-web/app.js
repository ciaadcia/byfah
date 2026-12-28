const form = document.querySelector('#search-form');
const cityInput = document.querySelector('#city');
const button = document.querySelector('#search-button');
const status = document.querySelector('#status');
const card = document.querySelector('#weather-card');

function describeWeather(code) {
  if (code === 0) return ['Clear sky', 'sunny'];
  if ([1, 2, 3].includes(code)) return ['Partly cloudy', 'cloudy'];
  if ([45, 48].includes(code)) return ['Foggy', 'cloudy'];
  if ([51, 53, 55, 56, 57].includes(code)) return ['Drizzle', 'rainy'];
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ['Rainy', 'rainy'];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snowy', 'snowy'];
  if ([95, 96, 99].includes(code)) return ['Thunderstorm', 'stormy'];
  return ['Current conditions', 'cloudy'];
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  button.disabled = true;
  button.textContent = 'One moment…';
  status.textContent = 'Taking a look outside…';
  try {
    const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
    geoUrl.search = new URLSearchParams({ name: city, count: '1', language: 'en', format: 'json' });
    const geoResponse = await fetch(geoUrl);
    if (!geoResponse.ok) throw new Error('Could not search for that city');
    const geoData = await geoResponse.json();
    const location = geoData.results?.[0];
    if (!location) throw new Error('city not found');

    const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
    weatherUrl.search = new URLSearchParams({
      latitude: location.latitude,
      longitude: location.longitude,
      current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,weather_code',
      temperature_unit: 'celsius',
      wind_speed_unit: 'ms',
      forecast_days: '1'
    });
    const weatherResponse = await fetch(weatherUrl);
    if (!weatherResponse.ok) throw new Error('Could not load weather');
    const data = await weatherResponse.json();
    const current = data.current;
    if (!current) throw new Error('Could not load weather');

    const [condition, apiWeatherType] = describeWeather(current.weather_code);
    const freezing = Number(current.temperature_2m) <= 0;
    const weatherType = freezing && apiWeatherType === 'sunny' ? 'snowy' : apiWeatherType;
    document.querySelector('#place').textContent = [location.name, location.country].filter(Boolean).join(', ').toUpperCase();
    document.querySelector('#condition').textContent = condition;
    document.querySelector('#temperature').innerHTML = `${Math.round(current.temperature_2m)}<span>°</span>`;
    document.querySelector('#humidity').innerHTML = `${Math.round(current.relative_humidity_2m)}<small>%</small>`;
    document.querySelector('#wind').innerHTML = `${Number(current.wind_speed_10m).toFixed(1)}<small>m/s</small>`;
    document.querySelector('#pressure').innerHTML = `${Math.round(current.surface_pressure)}<small>hPa</small>`;
    document.querySelector('#outlook').textContent = freezing && apiWeatherType === 'sunny' ? 'Freezing cold skies' : weatherType === 'snowy' ? 'Let it snow!' : weatherType === 'stormy' ? 'Thunder and lightning nearby' : weatherType === 'rainy' ? 'Rainy skies right now' : 'A little look outside';
    card.classList.remove('sunny', 'cloudy', 'rainy', 'snowy', 'stormy');
    card.classList.add(weatherType);
    card.classList.toggle('freezing', freezing);
    card.querySelector('.sun-art').hidden = freezing;
    status.textContent = `Here's the weather in ${location.name}.`;
  } catch (error) {
    status.textContent = error.message === 'city not found'
      ? "Couldn't find that city. Try another one?"
      : 'Could not load weather. Check your connection and try again.';
  } finally {
    button.disabled = false;
    button.innerHTML = 'Check weather <span aria-hidden="true">→</span>';
  }
});
