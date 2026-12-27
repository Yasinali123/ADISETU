import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Mic, Camera, CloudSun, MapPin, Sparkles, ArrowRight } from 'lucide-react';

export const HeroSection = ({ onStartFarm, onScanClick }) => {
  const { t } = useLanguage();

  return (
    <section className="relative pt-6 pb-8 sm:pt-10 sm:pb-12 overflow-hidden">
      {/* Subtle Ambient Accents */}
      <div className="absolute -top-10 right-0 w-72 h-72 bg-leaf-soft/15 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-harvest-amber/10 rounded-full blur-3xl -z-10 pointer-events-none" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">

        {/* Left Side: Clear Headline + 2 Simple Primary Actions */}
        <div className="lg:col-span-7 space-y-5 sm:space-y-6 animate-fadeIn">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper-card border border-paper-dark shadow-xs">
            <span className="w-2 h-2 rounded-full bg-leaf animate-pulse" />
            <span className="text-[11px] font-bold text-forest tracking-wide uppercase">
              {t('heroBadge')}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-forest tracking-tight leading-[1.1] whitespace-pre-line">
            {t('heroHeadline')}
          </h1>

          <p className="text-base sm:text-lg text-charcoal-muted max-w-xl font-normal leading-relaxed">
            {t('heroSubtext')}
          </p>

          {/* Two Big Clear Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              onClick={onStartFarm}
              className="px-6 py-4 rounded-2xl bg-forest hover:bg-forest-light text-paper font-bold text-base shadow-elevated-farm flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Mic className="w-5 h-5 text-harvest-amber" />
              <span>{t('btnSpeak')}</span>
              <ArrowRight className="w-4 h-4 text-harvest-amber/90" />
            </button>

            <button
              onClick={onScanClick}
              className="px-6 py-4 rounded-2xl bg-paper-card border-2 border-paper-dark hover:border-forest text-forest font-bold text-base shadow-soft-natural flex items-center justify-center gap-2.5 transition-all hover:bg-paper-muted active:scale-[0.98]"
            >
              <Camera className="w-5 h-5 text-leaf" />
              <span>{t('btnScanCrop')}</span>
            </button>
          </div>

          {/* Quick reassuring trust hint */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-charcoal-muted pt-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-harvest" />
              {t('locationDefault')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CloudSun className="w-3.5 h-3.5 text-harvest-amber" />
              {t('heroWeatherFallback')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-forest">
              <Sparkles className="w-3.5 h-3.5 text-leaf" />
              {t('footerDialect1')} • {t('footerDialect2')} • {t('footerDialect3')}
            </span>
          </div>
        </div>

        {/* Right Side: Compact Visual Card */}
        <div className="lg:col-span-5 animate-slideUp">
          <div className="relative rounded-3xl bg-forest p-2.5 shadow-elevated-farm border border-paper-dark/40">
            <div className="relative h-64 sm:h-80 lg:h-[340px] rounded-2xl overflow-hidden bg-forest-dark">
              <img
                src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80"
                alt="Jharkhand Paddy Field"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-dark/90 via-forest-dark/15 to-transparent" />
              <div className="absolute left-0 right-0 h-0.5 scanner-line animate-scan-line opacity-80" />

              {/* Compact Bottom Live Preview */}
              <div
                onClick={onScanClick}
                className="absolute bottom-3 left-3 right-3 bg-paper-card/95 backdrop-blur-md p-3.5 rounded-2xl border border-paper-dark shadow-lg flex items-center justify-between gap-3 cursor-pointer hover:bg-paper-card transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-leaf uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-harvest" />
                    <span>{t('heroLiveCheck')}</span>
                  </div>
                  <p className="text-sm font-extrabold text-forest truncate mt-0.5">
                    {t('heroLiveIssue')}
                  </p>
                  <p className="text-xs text-charcoal-muted truncate">
                    {t('heroLiveSub')}
                  </p>
                </div>
                <div className="text-right shrink-0 bg-harvest-pale px-3 py-1.5 rounded-xl border border-harvest/25">
                  <p className="text-base font-black text-harvest leading-none">91%</p>
                  <p className="text-[10px] uppercase font-bold text-forest mt-0.5">{t('heroLiveMatch')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
