import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { fetchLiveWeather, DISTRICT_LIST } from '../../api/weatherApi';
import {
  Mic,
  Camera,
  Compass,
  CloudSun,
  Layers,
  BookOpen,
  MapPin,
  History,
  IndianRupee,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  CloudRain,
  ShieldAlert,
  Activity,
  ChevronRight,
  Sparkles,
  SlidersHorizontal
} from 'lucide-react';

const CROP_OPTIONS = [
  'Paddy (Dhan)',
  'Tomato',
  'Maize (Makka)',
  'Arhar (Pigeon Pea)',
  'Mustard (Sarson)',
  'Vegetables (Sabzi)',
];

export const DashboardOverview = ({ onMicClick, onScanClick, onTabChange }) => {
  const { t } = useLanguage();
  const { profile, updateProfile } = useFarm();
  const [liveWeather, setLiveWeather] = useState(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLiveWeather(profile.district).then((data) => {
      if (active) setLiveWeather(data);
    });
    return () => {
      active = false;
    };
  }, [profile.district]);

  const weatherBadge = liveWeather
    ? `${liveWeather.currentTemp}°C • ${liveWeather.rainNext24h}% ${t('labelRain')}`
    : t('labelLoading');

  const mainActions = [
    {
      id: 'voice',
      title: t('btnSpeak'),
      subtitle: t('dashVoiceSub'),
      icon: Mic,
      accent: 'bg-forest text-harvest-amber',
      ring: 'hover:border-forest',
      badge: t('badgeVoiceFirst'),
      onClick: onMicClick,
    },
    {
      id: 'scan',
      title: t('navScan'),
      subtitle: t('dashScanSub'),
      icon: Camera,
      accent: 'bg-leaf text-paper',
      ring: 'hover:border-leaf',
      badge: t('badgeAiVision'),
      onClick: onScanClick,
    },
    {
      id: 'recommend',
      title: t('navRecommend'),
      subtitle: t('dashRecommendSub'),
      icon: Compass,
      accent: 'bg-harvest text-forest-dark',
      ring: 'hover:border-harvest',
      badge: t('badgeSmartPlan'),
      onClick: () => onTabChange('recommend'),
    },
    {
      id: 'weather',
      title: t('navWeather'),
      subtitle: t('dashWeatherSub'),
      icon: CloudSun,
      accent: 'bg-forest-light text-harvest-amber',
      ring: 'hover:border-forest-light',
      badge: weatherBadge,
      onClick: () => onTabChange('weather'),
    },
  ];

  const healthItems = [
    {
      tab: 'soil',
      label: t('healthSoil'),
      value: t('healthSoilVal'),
      icon: CheckCircle2,
      iconBg: 'bg-leaf-pale text-leaf',
      valueColor: 'text-forest',
    },
    {
      tab: 'scan',
      label: t('healthCrop'),
      value: profile.crop,
      icon: AlertTriangle,
      iconBg: 'bg-harvest-pale text-harvest',
      valueColor: 'text-harvest',
    },
    {
      tab: 'weather',
      label: t('healthWeather'),
      value: liveWeather ? `${liveWeather.currentTemp}°C • ${liveWeather.rainNext24h}% ${t('labelRain')}` : t('healthWeatherVal'),
      icon: CloudRain,
      iconBg: 'bg-paper-muted text-forest',
      valueColor: 'text-forest',
    },
    {
      tab: 'weather',
      label: t('healthRisk'),
      value: liveWeather
        ? liveWeather.humidity >= 78 || liveWeather.rainNext24h >= 60
          ? t('labelRiskHigh')
          : t('labelRiskLow')
        : t('healthRiskVal'),
      icon: ShieldAlert,
      iconBg: 'bg-harvest-pale text-harvest',
      valueColor: 'text-forest',
    },
  ];

  const secondaryTools = [
    {
      id: 'market',
      title: t('navMarket'),
      desc: t('navMarketDesc'),
      icon: IndianRupee,
    },
    {
      id: 'soil',
      title: t('navSoil'),
      desc: t('navSoilDesc'),
      icon: Layers,
    },
    {
      id: 'knowledge',
      title: t('navKnowledge'),
      desc: t('navKnowledgeDesc'),
      icon: BookOpen,
    },
    {
      id: 'history',
      title: t('navHistory'),
      desc: t('navHistoryDesc'),
      icon: History,
    },
  ];

  return (
    <section className="space-y-10 pb-6 animate-fadeIn">

      {/* 1. Primary 4 Easy-Tap Actions */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold text-harvest uppercase tracking-wider">
              {t('greeting')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-forest mt-0.5">
              {t('dashHeading')}
            </h2>
          </div>

          <button
            onClick={() => setShowProfileEdit((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-forest bg-paper-card hover:bg-leaf-pale px-3 py-1.5 rounded-full border border-paper-dark self-start sm:self-auto transition-colors"
            title="Edit your district & crop"
          >
            <MapPin className="w-3.5 h-3.5 text-harvest" />
            <span>{profile.district} • {profile.crop}</span>
            <SlidersHorizontal className="w-3 h-3 text-charcoal-muted ml-1" />
          </button>
        </div>

        {/* Inline Editable Farm Profile Bar */}
        {showProfileEdit && (
          <div className="bg-paper-card rounded-2xl p-4 border-2 border-leaf/40 shadow-soft-natural grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fadeIn">
            <div>
              <label className="text-[11px] font-bold text-forest uppercase block mb-1">{t('labelDistrict')}</label>
              <select
                value={profile.district}
                onChange={(e) => updateProfile({ district: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-paper border border-paper-dark text-xs font-bold text-forest"
              >
                {DISTRICT_LIST.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-forest uppercase block mb-1">{t('labelPrimaryCrop')}</label>
              <select
                value={profile.crop}
                onChange={(e) => updateProfile({ crop: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-paper border border-paper-dark text-xs font-bold text-forest"
              >
                {CROP_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-forest uppercase block mb-1">{t('labelLandSize')}</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={profile.landSize}
                onChange={(e) => updateProfile({ landSize: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-paper border border-paper-dark text-xs font-bold text-forest"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {mainActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={item.onClick}
                className={`group text-left bg-paper-card rounded-3xl p-5 border border-paper-dark shadow-soft-natural card-interactive flex flex-col justify-between gap-4 ${item.ring}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 ${item.accent}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold text-charcoal-muted bg-paper-muted px-2.5 py-1 rounded-full truncate">
                      {item.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-forest leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-charcoal-muted mt-1 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-extrabold text-forest group-hover:text-harvest transition-colors">
                  <span>{t('dashOpen')}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Compact Farm Health Snapshot */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg sm:text-xl font-extrabold text-forest flex items-center gap-2">
            <Activity className="w-5 h-5 text-harvest" />
            <span>{t('farmHealthTitle')}</span>
          </h3>
          <span className="text-[11px] font-bold text-charcoal-muted">
            {t('dashTapDetails')}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {healthItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={() => onTabChange(item.tab)}
                className="text-left bg-paper-card p-4 rounded-2xl border border-paper-dark shadow-xs card-interactive flex flex-col gap-2"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-charcoal-muted uppercase tracking-wide">
                    {item.label}
                  </p>
                  <p className={`text-sm font-black mt-0.5 leading-snug ${item.valueColor}`}>
                    {item.value}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Highlighted Recommended Action Banner */}
        <button
          onClick={() => onTabChange('weather')}
          className="w-full text-left bg-forest text-paper rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-soft-natural hover:bg-forest-light transition-colors"
        >
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-harvest text-forest-dark flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-harvest-amber uppercase tracking-wider">
                {t('healthAction')} • {profile.district}
              </p>
              <p className="text-sm sm:text-base font-bold text-paper mt-0.5">
                {t('healthActionVal')}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-harvest-amber shrink-0">
            <span>{t('navWeather')}</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </div>

      {/* 3. Quick Questions Strip */}
      <div className="bg-paper-card rounded-3xl p-5 sm:p-6 border border-paper-dark shadow-soft-natural space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-extrabold text-forest">
            {t('dashPopularTitle')}
          </h3>
          <button
            onClick={onMicClick}
            className="text-xs font-extrabold text-harvest hover:underline shrink-0"
          >
            {t('dashAskOwn')}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {t('quickQuestions').map((q, idx) => (
            <button
              key={idx}
              onClick={onMicClick}
              className="px-3.5 py-2 rounded-xl bg-paper hover:bg-leaf-pale border border-paper-dark hover:border-leaf text-xs font-semibold text-forest transition-all text-left flex items-center gap-2"
            >
              <Mic className="w-3.5 h-3.5 text-harvest shrink-0" />
              <span>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Explore More Farm Tools */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-extrabold text-forest">
          {t('dashMoreTools')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {secondaryTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => onTabChange(tool.id)}
                className="text-left bg-paper-card p-4 rounded-2xl border border-paper-dark shadow-xs card-interactive flex items-center gap-3.5 group"
              >
                <div className="w-11 h-11 rounded-xl bg-paper-muted text-forest group-hover:bg-forest group-hover:text-harvest-amber flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-forest truncate">{tool.title}</p>
                  <p className="text-xs text-charcoal-muted line-clamp-1 mt-0.5">{tool.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-charcoal-muted group-hover:text-forest shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

    </section>
  );
};
