import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { fetchLiveWeather, fetchLiveWeatherByCoords, DISTRICT_LIST } from '../../api/weatherApi';
import {
  ArrowRight,
  ScanLine,
  MessageSquareText,
  CloudRain,
  Layers,
  Warehouse,
  Sun,
  Wind,
  Droplets,
  Umbrella,
  AlertTriangle,
  Mic,
  MapPin,
  LocateFixed,
  Loader2,
  CheckCircle2,
  Sprout,
  Volume2,
} from 'lucide-react';

export const HomeDashboard = ({ onMicClick, onScanClick, onTabChange }) => {
  const { lang, setLang, t, playAudioResponse } = useLanguage();
  const {
    profile,
    location,
    locationStatus,
    locationError,
    detectLocation,
    selectManualDistrict,
  } = useFarm();
  const [liveWeather, setLiveWeather] = useState(null);

  const locationLabel =
    location?.displayName ||
    (locationStatus === 'detecting' ? 'Detecting location...' : 'Select location');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (location?.mode === 'auto' && location.lat != null && location.lon != null) {
          const data = await fetchLiveWeatherByCoords({
            lat: location.lat,
            lon: location.lon,
            label: location.displayName,
          });
          if (active) setLiveWeather(data);
        } else {
          const data = await fetchLiveWeather(location?.district || profile.district);
          if (active) setLiveWeather(data);
        }
      } catch (err) {
        console.warn('[HomeDashboard Weather]:', err.message);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [location?.mode, location?.lat, location?.lon, location?.displayName, location?.district, profile.district]);

  const services = [
    { id: 'scan', label: t('navScan'), icon: ScanLine, bg: 'bg-leaf-pale', iconColor: 'text-forest', onClick: onScanClick },
    { id: 'recommend', label: t('navRecommend'), icon: MessageSquareText, bg: 'bg-harvest-pale', iconColor: 'text-forest', onClick: () => onTabChange('recommend') },
    { id: 'weather', label: t('navWeather'), icon: CloudRain, bg: 'bg-leaf-pale', iconColor: 'text-forest', onClick: () => onTabChange('weather') },
    { id: 'soil', label: t('navSoil'), icon: Layers, bg: 'bg-harvest-pale', iconColor: 'text-forest', onClick: () => onTabChange('soil') },
    { id: 'history', label: t('navHistory'), icon: Warehouse, bg: 'bg-leaf-pale', iconColor: 'text-forest', onClick: () => onTabChange('history') },
  ];

  const temp = liveWeather?.currentTemp ?? 28;
  const rain = liveWeather?.rainNext24h ?? 20;
  const wind = liveWeather?.windSpeed ?? 12;
  const humidity = liveWeather?.humidity ?? 67;
  const healthScore = liveWeather && liveWeather.humidity >= 80 && liveWeather.rainNext24h >= 60 ? 74 : 85;
  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference * (1 - healthScore / 100);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fadeIn">
      {/* LEFT MAIN COLUMN (8 cols on xl) */}
      <div className="xl:col-span-8 space-y-5 min-w-0 order-2 xl:order-1">
        {/* 1. Hero Banner — Voice-First CTA */}
        <div className="relative rounded-3xl overflow-hidden bg-forest border border-paper-dark shadow-elevated-farm min-h-[240px] sm:min-h-[280px] flex items-center group">
          <img
            src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1400&q=80"
            alt="Jharkhand farmer field"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-90 transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/92 to-paper/15" />

          <div className="relative z-10 p-6 sm:p-9 max-w-lg space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-leaf-pale border border-forest/15 text-[11px] font-bold text-forest">
              <Mic className="w-3 h-3 text-forest" />
              <span>{t('heroBadge')}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-forest tracking-tight leading-[1.05]">
              {t('brandName')}
            </h1>
            <p className="text-base sm:text-lg font-bold text-forest leading-snug">
              {t('heroHeadline').replace('\n', ' ')}
            </p>
            <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed max-w-md">
              {t('heroSubtext')}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onMicClick}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-harvest-amber hover:bg-harvest text-forest-dark text-xs sm:text-sm font-extrabold transition-all hover:shadow-md active:scale-95"
              >
                <Mic className="w-4 h-4" />
                <span>{t('btnSpeak')}</span>
              </button>
              <button
                type="button"
                onClick={onScanClick}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-forest hover:bg-forest-light text-paper text-xs sm:text-sm font-bold transition-all active:scale-95"
              >
                <ScanLine className="w-4 h-4 text-harvest-amber" />
                <span>{t('navScan')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2. Quick Services Row (5 clean rounded tiles) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-forest flex items-center gap-2">
              <Sprout className="w-4 h-4 text-leaf" />
              <span>{lang === 'hi' ? 'त्वरित सेवाएं' : lang === 'sat' ? 'ᱞᱚᱜᱚᱱ ᱥᱮᱵᱟ' : 'Quick Services'}</span>
            </h2>
            <button
              type="button"
              onClick={() => onTabChange('market')}
              className="text-xs font-bold text-forest/80 hover:text-forest inline-flex items-center gap-1"
            >
              <span>{lang === 'hi' ? 'सभी देखें' : lang === 'sat' ? 'ᱡᱚᱛᱚ ᱧᱮᱞ' : 'View All'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={s.onClick}
                  className={`${s.bg} rounded-2xl p-4 border border-paper-dark/60 hover:border-forest flex flex-col items-center justify-center gap-2.5 text-center transition-all hover:-translate-y-0.5 active:scale-[0.98] min-h-[112px]`}
                >
                  <div className="w-11 h-11 rounded-xl bg-paper-card/80 flex items-center justify-center shadow-xs">
                    <Icon className={`w-6 h-6 ${s.iconColor}`} />
                  </div>
                  <span className="text-xs font-bold text-forest leading-tight">
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Bottom Row: Today's Advice + Crop Health Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Aaj ki Salah */}
          <div className="bg-paper-card rounded-2xl p-5 border border-paper-dark shadow-soft-natural space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-extrabold text-forest flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-leaf" />
                <span>{lang === 'hi' ? 'आज की सलाह' : lang === 'sat' ? 'ᱛᱮᱦᱮᱧᱟᱜ ᱥᱚᱞᱦᱮ' : "Today's Advice"}</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => playAudioResponse(`${t('healthActionVal')}. ${t('weatherActionDesc')}`, lang)}
                  aria-label="Listen to today's advice"
                  title="Listen"
                  className="p-1.5 rounded-lg bg-leaf-pale hover:bg-harvest-pale text-forest transition-colors"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('knowledge')}
                  className="text-xs font-bold text-forest/70 hover:text-forest inline-flex items-center gap-1"
                >
                  <span>{lang === 'hi' ? 'और पढ़ें' : 'More'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=260&q=75"
                alt="Golden paddy field"
                className="w-20 h-20 rounded-xl object-cover shrink-0 border border-paper-dark"
              />
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-forest leading-snug">
                  {t('healthActionVal')}
                </p>
                <p className="text-xs text-charcoal-muted leading-relaxed line-clamp-2">
                  {t('weatherActionDesc')}
                </p>
              </div>
            </div>
          </div>

          {/* Aapki Fasal ki Sthithi */}
          <div className="bg-paper-card rounded-2xl p-5 border border-paper-dark shadow-soft-natural space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-forest flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-leaf" />
              <span>{t('farmHealthTitle')}</span>
            </h3>

            <div className="flex items-center gap-4">
              {/* Circular SVG Health Ring (pure Forest Green + muted track) */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                  <circle cx="44" cy="44" r="36" fill="none" stroke="#E2EBE4" strokeWidth="8" />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    fill="none"
                    stroke="#162E22"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <span className="absolute text-lg font-black text-forest">{healthScore}%</span>
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <p className="text-xs font-bold text-forest flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-leaf shrink-0" />
                  <span className="truncate">{t('currentCrop')} — {t('healthSoilVal')}</span>
                </p>
                <p className="text-xs text-charcoal-muted leading-relaxed">
                  {liveWeather && liveWeather.humidity >= 78
                    ? t('labelRiskHigh')
                    : t('labelRiskLow')}
                </p>
                <button
                  type="button"
                  onClick={onScanClick}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest hover:bg-forest-light text-paper text-xs font-bold transition-colors"
                >
                  <span>{lang === 'hi' ? 'विस्तार से देखें' : lang === 'sat' ? 'ᱵᱟᱹᱲᱛᱤ ᱧᱮᱞ' : 'View Details'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN (4 cols on xl) — Voice Assistant card floats FIRST on mobile! */}
      <div className="xl:col-span-4 flex flex-col gap-5 min-w-0 order-1 xl:order-2">
        {/* 1. Weather Summary Card (2nd on mobile so Voice stays #1) */}
        <div className="order-2 xl:order-1 bg-paper-card rounded-2xl p-5 border border-paper-dark shadow-soft-natural space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-harvest-pale text-harvest-amber flex items-center justify-center shrink-0">
              <Sun className="w-7 h-7" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-3xl font-black text-forest leading-none">{temp}°C</p>
              <p className="text-xs font-semibold text-charcoal-muted mt-1 truncate">
                {liveWeather?.condition || 'Partly Cloudy'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                playAudioResponse(
                  lang === 'hi'
                    ? `${profile.district} में तापमान ${temp} डिग्री, बारिश की संभावना ${rain} प्रतिशत और नमी ${humidity} प्रतिशत है।`
                    : `${profile.district}: ${temp} degrees, ${rain} percent chance of rain, ${humidity} percent humidity.`,
                  lang === 'hi' ? 'hi' : 'en'
                )
              }
              aria-label="Listen to weather summary"
              title="Listen"
              className="p-2 rounded-xl bg-leaf-pale hover:bg-harvest-pale text-forest shrink-0 transition-colors"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 bg-paper rounded-xl px-3 py-2 border border-paper-dark/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-forest min-w-0 flex-1">
                {locationStatus === 'detecting' ? (
                  <Loader2 className="w-3.5 h-3.5 text-harvest animate-spin shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-harvest shrink-0" />
                )}
                <span className="truncate" title={locationLabel}>
                  {locationLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => detectLocation(true)}
                disabled={locationStatus === 'detecting'}
                title="Detect My Location"
                aria-label="Detect My Location"
                className="p-1.5 rounded-lg bg-leaf-pale hover:bg-harvest-pale text-forest shrink-0 transition-colors disabled:opacity-60"
              >
                <LocateFixed className={`w-3.5 h-3.5 ${locationStatus === 'detecting' ? 'animate-pulse' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <select
                value={location?.mode === 'manual' ? location.district : ''}
                onChange={(e) => {
                  if (e.target.value) selectManualDistrict(e.target.value);
                }}
                aria-label={t('labelDistrict')}
                className="bg-transparent text-[11px] font-semibold text-charcoal-muted focus:outline-none cursor-pointer truncate max-w-[70%]"
              >
                <option value="">
                  {location?.mode === 'auto' ? 'Switch district manually...' : 'Change district...'}
                </option>
                {DISTRICT_LIST.map((d) => (
                  <option key={d} value={d}>{d}, Jharkhand</option>
                ))}
              </select>
              {location?.mode === 'auto' && (
                <span className="text-[10px] font-bold text-leaf uppercase tracking-wide shrink-0">
                  GPS
                </span>
              )}
            </div>

            {locationStatus === 'error' && locationError && (
              <div className="flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg bg-harvest-pale/70 border border-harvest/30 text-[11px] text-forest">
                <span className="leading-snug">{locationError}</span>
                <button
                  type="button"
                  onClick={() => detectLocation(true)}
                  className="font-extrabold text-forest underline shrink-0"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 divide-x divide-paper-dark/70 text-center">
            <div className="px-1 space-y-1">
              <Umbrella className="w-4 h-4 text-forest mx-auto" />
              <p className="text-xs font-black text-forest">{rain}%</p>
              <p className="text-[11px] text-charcoal-muted">{t('labelRain')}</p>
            </div>
            <div className="px-1 space-y-1">
              <Wind className="w-4 h-4 text-forest mx-auto" />
              <p className="text-xs font-black text-forest">{wind} km/h</p>
              <p className="text-[11px] text-charcoal-muted">Wind</p>
            </div>
            <div className="px-1 space-y-1">
              <Droplets className="w-4 h-4 text-forest mx-auto" />
              <p className="text-xs font-black text-forest">{humidity}%</p>
              <p className="text-[11px] text-charcoal-muted">Humidity</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('weather')}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-harvest-pale hover:bg-harvest-amber/30 border border-harvest/30 text-left transition-colors"
          >
            <span className="flex items-center gap-2 text-xs font-bold text-forest min-w-0">
              <AlertTriangle className="w-4 h-4 text-harvest shrink-0" />
              <span className="truncate">{t('healthWeatherVal')}</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-forest shrink-0" />
          </button>
        </div>

        {/* 2. Dark Forest Green Voice-First Assistant Card (FIRST on mobile!) */}
        <div className="order-1 xl:order-2 bg-forest rounded-2xl p-5 sm:p-6 text-paper shadow-elevated-farm space-y-4 border border-forest-light text-center">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-paper truncate">
              {t('brandName')} {lang === 'hi' ? 'आवाज सहायक' : lang === 'sat' ? 'ᱟᱲᱟᱝ ᱥᱟᱛᱷᱤ' : 'Voice Assistant'}
            </h3>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-harvest-amber">
              <span className="w-2 h-2 rounded-full bg-harvest-amber animate-pulse" />
              {lang === 'hi' ? 'तैयार' : lang === 'sat' ? 'ᱛᱮᱭᱟᱨ' : 'Ready'}
            </span>
          </div>

          <p className="text-sm font-semibold text-paper leading-snug">
            {t('askFarmHeading')}
          </p>
          <p className="text-xs text-paper/75 -mt-2 leading-relaxed">
            {t('askFarmSubtext')}
          </p>

          {/* Subtle waveform */}
          <div className="flex items-center justify-center gap-1 h-7">
            <span className="w-1 rounded-full bg-harvest-amber/60 animate-wave-1" />
            <span className="w-1 rounded-full bg-paper/60 animate-wave-2" />
            <span className="w-1 rounded-full bg-harvest-amber/70 animate-wave-3" />
            <span className="w-1 rounded-full bg-paper/65 animate-wave-4" />
            <span className="w-1 rounded-full bg-harvest-amber/60 animate-wave-5" />
            <span className="w-1 rounded-full bg-paper/55 animate-wave-2" />
            <span className="w-1 rounded-full bg-harvest-amber/60 animate-wave-1" />
          </div>

          <div className="flex flex-col items-center gap-2 py-1">
            <button
              type="button"
              onClick={onMicClick}
              aria-label={t('btnSpeak')}
              className="relative w-20 h-20 rounded-full bg-harvest-amber hover:bg-harvest text-forest-dark flex items-center justify-center shadow-glow-harvest ring-4 ring-harvest-amber/25 transition-transform hover:scale-105 active:scale-95"
            >
              <Mic className="w-9 h-9" />
            </button>
            <span className="text-xs font-extrabold text-harvest-amber tracking-wide">
              {t('btnSpeak')}
            </span>
          </div>

          {/* Quick spoken question suggestions */}
          <div className="flex flex-wrap justify-center gap-1.5 pt-1">
            {t('quickQuestions').slice(0, 2).map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={onMicClick}
                className="px-2.5 py-1 rounded-full bg-forest-light hover:bg-forest-subtle border border-paper/10 text-[11px] font-medium text-paper/90 truncate max-w-full transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-forest-light p-1 rounded-full">
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`py-1.5 rounded-full text-xs font-bold transition-all ${
                lang === 'hi' ? 'bg-leaf text-paper' : 'text-paper/75 hover:text-paper'
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              onClick={() => setLang('sat')}
              className={`py-1.5 rounded-full text-xs font-bold transition-all ${
                lang === 'sat' ? 'bg-leaf text-paper' : 'text-paper/75 hover:text-paper'
              }`}
            >
              ᱥᱟᱱᱛᱟᱲᱤ
            </button>
          </div>
        </div>

        {/* 3. Small Farming Info Banner */}
        <div className="order-3 bg-leaf-pale rounded-2xl p-5 border border-paper-dark flex items-center justify-between gap-3">
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-extrabold text-forest leading-tight">
              {lang === 'hi'
                ? 'बेहतर खेती, समृद्ध किसान'
                : lang === 'sat'
                ? 'ᱱᱟᱯᱟᱭ ᱪᱟᱥ, ᱥᱚᱢᱨᱤᱫᱽ ᱪᱟᱥᱤ'
                : 'Better Farming, Stronger Farmers'}
            </h3>
            <button
              type="button"
              onClick={() => onTabChange('recommend')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-forest hover:bg-forest-light text-paper text-xs font-bold transition-colors"
            >
              <span>{t('brandName')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-paper-card text-forest flex items-center justify-center shrink-0 border border-paper-dark">
            <Sprout className="w-6 h-6" />
          </div>
        </div>
      </div>
    </div>
  );
};

