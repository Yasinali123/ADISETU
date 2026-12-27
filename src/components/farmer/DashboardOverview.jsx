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
  History,
  IndianRupee,
  ChevronRight,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
  CloudRain,
  ShieldAlert,
  MapPin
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

  const mainActions = [
    {
      id: 'voice',
      title: t('btnSpeak'),
      subtitle: t('dashVoiceSub'),
      icon: Mic,
      iconClass: 'bg-forest text-harvest-amber',
      onClick: onMicClick,
    },
    {
      id: 'scan',
      title: t('navScan'),
      subtitle: t('dashScanSub'),
      icon: Camera,
      iconClass: 'bg-leaf-pale text-forest',
      onClick: onScanClick,
    },
    {
      id: 'recommend',
      title: t('navRecommend'),
      subtitle: t('dashRecommendSub'),
      icon: Compass,
      iconClass: 'bg-harvest-pale text-harvest',
      onClick: () => onTabChange('recommend'),
    },
    {
      id: 'weather',
      title: t('navWeather'),
      subtitle: liveWeather
        ? `${liveWeather.currentTemp}°C • ${liveWeather.rainNext24h}% ${t('labelRain')}`
        : t('dashWeatherSub'),
      icon: CloudSun,
      iconClass: 'bg-paper-muted text-forest',
      onClick: () => onTabChange('weather'),
    },
  ];

  const healthMetrics = [
    {
      tab: 'soil',
      label: t('healthSoil'),
      value: t('healthSoilVal'),
      icon: CheckCircle2,
      color: 'text-leaf',
    },
    {
      tab: 'scan',
      label: t('healthCrop'),
      value: profile.crop,
      icon: MapPin,
      color: 'text-forest',
    },
    {
      tab: 'weather',
      label: t('healthWeather'),
      value: liveWeather
        ? `${liveWeather.currentTemp}°C • ${liveWeather.rainNext24h}% ${t('labelRain')}`
        : t('labelLoading'),
      icon: CloudRain,
      color: 'text-forest',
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
      color: liveWeather && (liveWeather.humidity >= 78 || liveWeather.rainNext24h >= 60) ? 'text-harvest' : 'text-leaf',
    },
  ];

  const secondaryTools = [
    { id: 'market', title: t('navMarket'), desc: t('navMarketDesc'), icon: IndianRupee },
    { id: 'soil', title: t('navSoil'), desc: t('navSoilDesc'), icon: Layers },
    { id: 'knowledge', title: t('navKnowledge'), desc: t('navKnowledgeDesc'), icon: BookOpen },
    { id: 'history', title: t('navHistory'), desc: t('navHistoryDesc'), icon: History },
  ];

  return (
    <section className="py-8 sm:py-10 space-y-10">

      {/* 1. Primary Actions */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-charcoal-muted">{t('greeting')}</p>
            <h2 className="text-xl sm:text-2xl font-bold text-forest mt-0.5">
              {t('dashHeading')}
            </h2>
          </div>

          <button
            onClick={() => setShowProfileEdit((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-forest bg-paper-card hover:bg-paper-muted px-3 py-2 rounded-lg border border-paper-dark self-start sm:self-auto transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-leaf" />
            <span>{profile.district} • {profile.crop}</span>
          </button>
        </div>

        {/* Clean inline Farm Profile editor */}
        {showProfileEdit && (
          <div className="bg-paper-card rounded-xl p-4 border border-paper-dark shadow-soft-natural grid grid-cols-1 sm:grid-cols-3 gap-3 animate-fadeIn">
            <div>
              <label className="text-xs font-medium text-charcoal-muted block mb-1">
                {t('labelDistrict')}
              </label>
              <select
                value={profile.district}
                onChange={(e) => updateProfile({ district: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-paper-dark text-sm font-medium text-forest"
              >
                {DISTRICT_LIST.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-charcoal-muted block mb-1">
                {t('labelPrimaryCrop')}
              </label>
              <select
                value={profile.crop}
                onChange={(e) => updateProfile({ crop: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-paper-dark text-sm font-medium text-forest"
              >
                {CROP_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-charcoal-muted block mb-1">
                {t('labelLandSize')}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={profile.landSize}
                onChange={(e) => updateProfile({ landSize: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg bg-paper border border-paper-dark text-sm font-medium text-forest"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {mainActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={item.onClick}
                className="group text-left bg-paper-card rounded-xl p-5 border border-paper-dark shadow-soft-natural card-interactive flex flex-col justify-between gap-4 min-h-[140px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${item.iconClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-charcoal-muted/60 group-hover:text-forest transition-colors mt-1" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-forest leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-charcoal-muted mt-1 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Unified Farm Status Card */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-forest">
          {t('farmHealthTitle')}
        </h3>

        <div className="bg-paper-card rounded-xl border border-paper-dark shadow-soft-natural overflow-hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-paper-dark/70">
            {healthMetrics.map((m, idx) => {
              const Icon = m.icon;
              return (
                <button
                  key={idx}
                  onClick={() => onTabChange(m.tab)}
                  className="text-left p-4 sm:p-5 hover:bg-paper transition-colors flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-1.5 text-xs font-medium text-charcoal-muted">
                    <Icon className={`w-4 h-4 shrink-0 ${m.color}`} />
                    <span className="truncate">{m.label}</span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-forest leading-snug">
                    {m.value}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Calm actionable advice footer row */}
          <button
            onClick={() => onTabChange('weather')}
            className="w-full text-left border-t border-paper-dark/70 border-l-4 border-l-harvest bg-harvest-pale/45 hover:bg-harvest-pale/75 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-harvest shrink-0 mt-0.5 sm:mt-0" />
              <p className="text-xs sm:text-sm font-medium text-forest">
                <span className="font-bold">{t('healthAction')}: </span>
                {t('healthActionVal')}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-harvest shrink-0" />
          </button>
        </div>
      </div>

      {/* 3. Quick Questions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-forest">
            {t('dashPopularTitle')}
          </h3>
          <button
            onClick={onMicClick}
            className="text-xs font-semibold text-leaf hover:text-forest transition-colors shrink-0"
          >
            {t('dashAskOwn')}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {t('quickQuestions').map((q, idx) => (
            <button
              key={idx}
              onClick={onMicClick}
              className="text-left bg-paper-card hover:bg-paper-muted border border-paper-dark px-4 py-3 rounded-xl flex items-center justify-between gap-3 transition-colors"
            >
              <span className="text-sm font-medium text-forest">{q}</span>
              <Mic className="w-4 h-4 text-charcoal-muted shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* 4. More Tools */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-forest">
          {t('dashMoreTools')}
        </h3>
        <div className="bg-paper-card rounded-xl border border-paper-dark shadow-soft-natural divide-y divide-paper-dark/70 overflow-hidden">
          {secondaryTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                onClick={() => onTabChange(tool.id)}
                className="w-full text-left px-4 sm:px-5 py-4 hover:bg-paper transition-colors flex items-center gap-3.5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-paper-muted text-forest flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-forest">{tool.title}</p>
                  <p className="text-xs text-charcoal-muted mt-0.5 truncate">{tool.desc}</p>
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
