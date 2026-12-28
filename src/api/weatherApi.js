/**
 * Live Agro-Meteorological Weather Service via Open-Meteo (free, no API key required).
 * Includes coordinates for all 24 Jharkhand districts + localStorage offline cache.
 */

export const JHARKHAND_DISTRICTS = {
  Ranchi: { lat: 23.3441, lon: 85.3096 },
  Khunti: { lat: 23.0772, lon: 85.2784 },
  Hazaribagh: { lat: 23.9925, lon: 85.3637 },
  'West Singhbhum': { lat: 22.5562, lon: 85.8042 },
  'East Singhbhum': { lat: 22.8046, lon: 86.2029 },
  Dumka: { lat: 24.2676, lon: 87.2497 },
  Giridih: { lat: 24.1916, lon: 86.3009 },
  Dhanbad: { lat: 23.7957, lon: 86.4304 },
  Deoghar: { lat: 24.4852, lon: 86.6948 },
  Palamu: { lat: 24.0419, lon: 84.0722 },
  Gumla: { lat: 23.0434, lon: 84.5416 },
  Garhwa: { lat: 24.1613, lon: 83.8091 },
  Chatra: { lat: 24.2055, lon: 84.8721 },
  Koderma: { lat: 24.4676, lon: 85.5936 },
  Bokaro: { lat: 23.6693, lon: 86.1511 },
  Ramgarh: { lat: 23.6331, lon: 85.5149 },
  Latehar: { lat: 23.7441, lon: 84.4998 },
  Simdega: { lat: 22.6161, lon: 84.5024 },
  'Seraikela Kharsawan': { lat: 22.7016, lon: 85.9329 },
  Jamtara: { lat: 23.9628, lon: 86.8035 },
  Godda: { lat: 24.8286, lon: 87.2121 },
  Sahibganj: { lat: 25.2435, lon: 87.6431 },
  Pakur: { lat: 24.6338, lon: 87.8482 },
  Lohardaga: { lat: 23.4348, lon: 84.6826 },
};

export const DISTRICT_LIST = Object.keys(JHARKHAND_DISTRICTS);

function describeWeatherCode(code) {
  if (code === 0) return { label: 'Clear Sky', kind: 'sun' };
  if (code <= 3) return { label: 'Partly Cloudy', kind: 'sun' };
  if (code <= 48) return { label: 'Mist / Fog', kind: 'cloud' };
  if (code <= 67) return { label: 'Rain Expected', kind: 'rain' };
  if (code <= 77) return { label: 'Light Showers', kind: 'rain' };
  if (code <= 82) return { label: 'Heavy Rain', kind: 'rain' };
  if (code >= 95) return { label: 'Thunderstorm', kind: 'storm' };
  return { label: 'Variable Clouds', kind: 'cloud' };
}

function getFarmingAdvice(rainProb, precipMm, humidity) {
  if (rainProb >= 70 || precipMm >= 10) {
    return 'AVOID spraying pesticides or fertilizers today. Rainfall will wash away treatments. Clear drainage channels.';
  }
  if (rainProb >= 40 || precipMm >= 2) {
    return 'Light rain possible. Complete weeding or harvesting early; postpone chemical spraying until skies clear.';
  }
  if (humidity >= 80) {
    return 'High humidity increases fungal risk (blight/leaf spot). Inspect lower leaves and avoid overhead watering.';
  }
  return 'Favorable day for field work, top dressing, weeding, or organic neem spray in the evening.';
}

function buildFallbackWeather(district) {
  return {
    district,
    location: `${district}, Jharkhand`,
    isLive: false,
    updatedAt: new Date().toISOString(),
    currentTemp: 28,
    humidity: 76,
    windSpeed: 12,
    condition: 'Partly Cloudy',
    rainNext24h: 35,
    precipNext24h: 4,
    actionTitle: 'Agricultural Action',
    actionAdvice: getFarmingAdvice(35, 4, 76),
    riskTitle: 'Crop Risk Forecast',
    riskAdvice: 'Monitor lower leaves for fungal spots when humidity exceeds 75%.',
    days: [
      { day: 'Today', temp: 28, minTemp: 21, rainProb: 35, precipMm: 4, kind: 'sun', condition: 'Partly Cloudy', action: getFarmingAdvice(35, 4, 76) },
      { day: 'Tomorrow', temp: 26, minTemp: 20, rainProb: 75, precipMm: 14, kind: 'rain', condition: 'Rain Expected', action: getFarmingAdvice(75, 14, 85) },
      { day: 'Day 3', temp: 27, minTemp: 20, rainProb: 50, precipMm: 6, kind: 'storm', condition: 'Passing Showers', action: getFarmingAdvice(50, 6, 80) },
      { day: 'Day 4', temp: 29, minTemp: 21, rainProb: 15, precipMm: 0, kind: 'sun', condition: 'Clear Sky', action: getFarmingAdvice(15, 0, 62) },
    ],
  };
}

export async function fetchLiveWeatherByCoords({ lat, lon, label = '' }) {
  const safeLat = Number(lat);
  const safeLon = Number(lon);
  if (!Number.isFinite(safeLat) || !Number.isFinite(safeLon)) {
    throw new Error('Invalid coordinates for weather lookup.');
  }

  const displayLabel = label || `${safeLat.toFixed(2)}, ${safeLon.toFixed(2)}`;
  const cacheKey = `adisetu_weather_gps_${safeLat.toFixed(2)}_${safeLon.toFixed(2)}`;

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${safeLat}&longitude=${safeLon}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=auto&forecast_days=4`;

    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`Weather API HTTP ${res.status}`);
    const data = await res.json();

    const cur = data.current || {};
    const daily = data.daily || {};
    const curDesc = describeWeatherCode(cur.weather_code ?? 1);

    const days = (daily.time || []).slice(0, 4).map((isoDate, idx) => {
      const d = new Date(isoDate + 'T00:00:00');
      const dayLabel =
        idx === 0
          ? 'Today'
          : idx === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      const rainProb = Math.round(daily.precipitation_probability_max?.[idx] ?? 0);
      const precipMm = Number((daily.precipitation_sum?.[idx] ?? 0).toFixed(1));
      const desc = describeWeatherCode(daily.weather_code?.[idx] ?? 1);
      const maxT = Math.round(daily.temperature_2m_max?.[idx] ?? 28);
      const minT = Math.round(daily.temperature_2m_min?.[idx] ?? 20);
      const estHum = Math.max(cur.relative_humidity_2m ?? 70, rainProb >= 60 ? 84 : 62);

      return {
        day: dayLabel,
        temp: maxT,
        minTemp: minT,
        rainProb,
        precipMm,
        kind: desc.kind,
        condition: `${desc.label}${precipMm > 0 ? ` (${precipMm}mm)` : ''}`,
        action: getFarmingAdvice(rainProb, precipMm, estHum),
      };
    });

    const todayRain = days[0]?.rainProb ?? 0;
    const todayPrecip = days[0]?.precipMm ?? 0;
    const hum = Math.round(cur.relative_humidity_2m ?? 70);

    const result = {
      district: displayLabel,
      location: displayLabel,
      lat: safeLat,
      lon: safeLon,
      isLive: true,
      updatedAt: new Date().toISOString(),
      currentTemp: Math.round(cur.temperature_2m ?? 28),
      humidity: hum,
      windSpeed: Math.round(cur.wind_speed_10m ?? 10),
      condition: curDesc.label,
      rainNext24h: todayRain,
      precipNext24h: todayPrecip,
      actionTitle: 'Agricultural Action',
      actionAdvice: getFarmingAdvice(todayRain, todayPrecip, hum),
      riskTitle: 'Crop Risk Forecast',
      riskAdvice:
        hum >= 78 || todayRain >= 60
          ? 'Elevated fungal risk (Sheath Blight & Leaf Spot) due to high humidity and rain likelihood.'
          : 'Low fungal risk today. Good air circulation; keep monitoring soil moisture.',
      days,
    };

    try {
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      // Ignore cache error
    }

    return result;
  } catch (err) {
    console.warn('[Weather API] GPS lookup failed, checking cache:', err.message);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return { ...JSON.parse(cached), isLive: false };
    } catch {
      // Ignore cache error
    }
    throw new Error('Could not fetch live weather for your location. Please check your internet and retry.');
  }
}

export async function fetchLiveWeather(district = 'Khunti') {
  const safeDistrict = JHARKHAND_DISTRICTS[district] ? district : 'Khunti';
  const coords = JHARKHAND_DISTRICTS[safeDistrict];
  const cacheKey = `adisetu_weather_${safeDistrict}`;

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
      `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Asia%2FKolkata&forecast_days=4`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather API HTTP ${res.status}`);
    const data = await res.json();

    const cur = data.current || {};
    const daily = data.daily || {};
    const curDesc = describeWeatherCode(cur.weather_code ?? 1);

    const days = (daily.time || []).slice(0, 4).map((isoDate, idx) => {
      const d = new Date(isoDate + 'T00:00:00');
      const dayLabel =
        idx === 0
          ? 'Today'
          : idx === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      const rainProb = Math.round(daily.precipitation_probability_max?.[idx] ?? 0);
      const precipMm = Number((daily.precipitation_sum?.[idx] ?? 0).toFixed(1));
      const desc = describeWeatherCode(daily.weather_code?.[idx] ?? 1);
      const maxT = Math.round(daily.temperature_2m_max?.[idx] ?? 28);
      const minT = Math.round(daily.temperature_2m_min?.[idx] ?? 20);
      const estHum = Math.max(cur.relative_humidity_2m ?? 70, rainProb >= 60 ? 84 : 62);

      return {
        day: dayLabel,
        temp: maxT,
        minTemp: minT,
        rainProb,
        precipMm,
        kind: desc.kind,
        condition: `${desc.label}${precipMm > 0 ? ` (${precipMm}mm)` : ''}`,
        action: getFarmingAdvice(rainProb, precipMm, estHum),
      };
    });

    const todayRain = days[0]?.rainProb ?? 0;
    const todayPrecip = days[0]?.precipMm ?? 0;
    const hum = Math.round(cur.relative_humidity_2m ?? 70);

    const result = {
      district: safeDistrict,
      location: `${safeDistrict}, Jharkhand`,
      isLive: true,
      updatedAt: new Date().toISOString(),
      currentTemp: Math.round(cur.temperature_2m ?? 28),
      humidity: hum,
      windSpeed: Math.round(cur.wind_speed_10m ?? 10),
      condition: curDesc.label,
      rainNext24h: todayRain,
      precipNext24h: todayPrecip,
      actionTitle: 'Agricultural Action',
      actionAdvice: getFarmingAdvice(todayRain, todayPrecip, hum),
      riskTitle: 'Crop Risk Forecast',
      riskAdvice:
        hum >= 78 || todayRain >= 60
          ? 'Elevated fungal risk (Sheath Blight & Leaf Spot) due to high humidity and rain likelihood.'
          : 'Low fungal risk today. Good air circulation; keep monitoring soil moisture.',
      days,
    };

    try {
      localStorage.setItem(cacheKey, JSON.stringify(result));
    } catch {
      // Ignore cache error
    }

    return result;
  } catch (err) {
    console.warn('[Weather API] Using cached/fallback weather:', err.message);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        return { ...JSON.parse(cached), isLive: false };
      }
    } catch {
      // Ignore cache read error
    }
    return buildFallbackWeather(safeDistrict);
  }
}

