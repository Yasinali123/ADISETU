import React, { useEffect, useState, useCallback } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { fetchLiveWeather, fetchLiveWeatherByCoords, DISTRICT_LIST } from '../../api/weatherApi';
import {
  CloudRain,
  Sun,
  CloudLightning,
  Cloud,
  AlertTriangle,
  MapPin,
  LocateFixed,
  Loader2,
  RefreshCw,
  Droplets,
  Wind,
  Share2,
  WifiOff,
  CheckCircle2,
} from 'lucide-react';

const ICON_BY_KIND = {
  sun: Sun,
  rain: CloudRain,
  storm: CloudLightning,
  cloud: Cloud,
};

export const WeatherIntelligence = () => {
  const { t } = useLanguage();
  const {
    profile,
    location,
    locationStatus,
    locationError,
    detectLocation,
    selectManualDistrict,
  } = useFarm();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weatherError, setWeatherError] = useState('');

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setWeatherError('');
    try {
      if (location?.mode === 'auto' && location.lat != null && location.lon != null) {
        const data = await fetchLiveWeatherByCoords({
          lat: location.lat,
          lon: location.lon,
          label: location.displayName,
        });
        setWeather(data);
      } else {
        const data = await fetchLiveWeather(location?.district || profile.district);
        setWeather(data);
      }
    } catch (err) {
      setWeatherError(err.message || 'Could not load live weather right now.');
    } finally {
      setLoading(false);
    }
  }, [location?.mode, location?.lat, location?.lon, location?.displayName, location?.district, profile.district]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  const handleShareWhatsApp = () => {
    if (!weather) return;
    const msg =
      `🌾 ADISETU Weather Alert — ${weather.location}\n` +
      `Temp: ${weather.currentTemp}°C | Humidity: ${weather.humidity}% | Wind: ${weather.windSpeed} km/h\n` +
      `Condition: ${weather.condition} (Rain chance: ${weather.rainNext24h}%)\n` +
      `Advice: ${weather.actionAdvice}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="py-6 sm:py-8 max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-harvest bg-harvest-pale px-3 py-1 rounded-full">
          {weather?.isLive ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-leaf" />
              Live Open-Meteo Forecast
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-harvest" />
              Cached / Offline Mode
            </>
          )}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-forest">
          {t('weatherTitle')}
        </h2>
        <p className="text-sm sm:text-base text-charcoal-muted max-w-xl mx-auto">
          {t('weatherSub')}
        </p>
      </div>

      {/* GPS Detected Location Bar + Manual District Selector + Actions */}
      <div className="bg-paper-card rounded-2xl p-4 border border-paper-dark shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {locationStatus === 'detecting' ? (
              <Loader2 className="w-5 h-5 text-harvest animate-spin shrink-0" />
            ) : (
              <MapPin className="w-5 h-5 text-harvest shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-forest truncate">
                {location?.displayName || (locationStatus === 'detecting' ? 'Detecting your GPS location...' : `${profile.district}, Jharkhand`)}
              </p>
              {location?.mode === 'auto' && (
                <p className="text-[11px] font-semibold text-charcoal-muted truncate">
                  {[
                    location.village && `Village: ${location.village}`,
                    location.district && `District: ${location.district}`,
                    location.state && `State: ${location.state}`,
                    location.country && `Country: ${location.country}`,
                  ].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => detectLocation(true)}
              disabled={locationStatus === 'detecting'}
              className="px-3.5 py-2 rounded-xl bg-harvest-amber hover:bg-harvest text-forest-dark text-xs font-extrabold flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <LocateFixed className={`w-3.5 h-3.5 ${locationStatus === 'detecting' ? 'animate-pulse' : ''}`} />
              <span>Detect My Location</span>
            </button>

            <button
              onClick={loadWeather}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-paper border border-paper-dark hover:border-forest text-xs font-bold text-forest flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={handleShareWhatsApp}
              disabled={!weather}
              className="px-3.5 py-2 rounded-xl bg-leaf hover:bg-forest text-paper text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Manual override selector */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-paper-dark/60">
          <label htmlFor="weather-district" className="text-[11px] font-bold text-charcoal-muted uppercase shrink-0">
            Manual District:
          </label>
          <select
            id="weather-district"
            value={location?.mode === 'manual' ? location.district : ''}
            onChange={(e) => {
              if (e.target.value) selectManualDistrict(e.target.value);
            }}
            className="flex-1 sm:max-w-xs px-3 py-1.5 rounded-lg bg-paper border border-paper-dark text-xs font-bold text-forest focus:outline-none focus:border-forest"
          >
            <option value="">
              {location?.mode === 'auto' ? 'Using Automatic GPS (pick to override)' : 'Select District'}
            </option>
            {DISTRICT_LIST.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {locationStatus === 'error' && locationError && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-harvest-pale/70 border border-harvest/40 text-xs font-semibold text-forest">
            <span>{locationError}</span>
            <button
              type="button"
              onClick={() => detectLocation(true)}
              className="font-extrabold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {weatherError && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-harvest-pale/70 border border-harvest/40 text-xs font-semibold text-forest">
            <span>{weatherError}</span>
            <button
              type="button"
              onClick={loadWeather}
              className="font-extrabold underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Main Agriculture Weather Card */}
      {loading && !weather ? (
        <div className="bg-paper-card rounded-3xl p-10 border border-paper-dark text-center text-sm font-bold text-charcoal-muted animate-pulse">
          Loading live forecast for {profile.district}, Jharkhand...
        </div>
      ) : weather ? (
        <div className="bg-paper-card rounded-3xl p-5 sm:p-8 border border-paper-dark shadow-soft-natural space-y-6">
          {/* Current Weather Banner */}
          <div className="bg-forest text-paper rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
            <div className="space-y-2">
              <span className="text-xs font-bold text-harvest-amber uppercase tracking-wider">
                {weather.location} • {weather.isLive ? 'Live Readout' : 'Saved Snapshot'}
              </span>
              <div className="flex items-center gap-4">
                <span className="text-4xl sm:text-5xl font-black text-paper">
                  {weather.currentTemp}°C
                </span>
                <div>
                  <p className="text-sm font-bold text-paper-muted">{weather.condition}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-harvest-amber font-bold mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="w-3.5 h-3.5" />
                      {weather.humidity}% Humidity
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wind className="w-3.5 h-3.5" />
                      {weather.windSpeed} km/h
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-forest-light p-4 rounded-xl border border-leaf-soft/30 max-w-sm">
              <p className="text-xs font-bold uppercase text-harvest-amber">{weather.actionTitle}</p>
              <p className="text-xs font-semibold text-paper mt-1 leading-relaxed">
                {weather.actionAdvice}
              </p>
            </div>
          </div>

          {/* Risk Connection */}
          <div className="p-4 rounded-2xl bg-harvest-pale border border-harvest/40 text-forest text-xs font-semibold flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-harvest shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-sm">{weather.riskTitle}</p>
              <p className="mt-0.5">{weather.riskAdvice}</p>
            </div>
          </div>

          {/* 4-Day Agriculture Forecast Timeline */}
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-forest uppercase tracking-wider">
              4-Day Farming Timeline & Action Guide
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {weather.days.map((item, idx) => {
                const IconComp = ICON_BY_KIND[item.kind] || Cloud;
                const highRain = item.rainProb >= 60;
                return (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl border transition-all ${
                      highRain
                        ? 'bg-paper-muted border-harvest border-2 shadow-xs'
                        : 'bg-paper border-paper-dark'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-paper-dark/40">
                      <div className="flex items-center gap-2">
                        <IconComp className="w-5 h-5 text-harvest" />
                        <span className="text-sm font-black text-forest">{item.day}</span>
                      </div>
                      <span className="text-sm font-black text-forest">
                        {item.temp}° / <span className="text-charcoal-muted font-bold">{item.minTemp}°C</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2 text-xs font-bold">
                      <span className="text-charcoal-muted">{item.condition}</span>
                      <span className={highRain ? 'text-harvest' : 'text-leaf'}>
                        Rain: {item.rainProb}%
                      </span>
                    </div>

                    <div className="mt-3 pt-2 border-t border-paper-dark/20 text-xs font-semibold text-charcoal">
                      <span className="text-[10px] uppercase font-extrabold text-forest block mb-0.5">
                        Recommended Action:
                      </span>
                      {item.action}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
