import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { Mic, Camera, MapPin, ChevronRight } from 'lucide-react';

export const HeroSection = ({ onStartFarm, onScanClick }) => {
  const { t } = useLanguage();
  const { profile } = useFarm();

  return (
    <section className="pt-6 pb-8 sm:pt-10 sm:pb-12 border-b border-paper-dark/80">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

        {/* Left: Calm, high-contrast headline + two clear primary actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-leaf">
            <MapPin className="w-3.5 h-3.5" />
            <span>{profile.district} • {profile.crop}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold text-forest tracking-tight leading-[1.14] whitespace-pre-line">
            {t('heroHeadline')}
          </h1>

          <p className="text-base sm:text-lg text-charcoal-muted max-w-xl leading-relaxed">
            {t('heroSubtext')}
          </p>

          {/* Primary & Secondary Farmer Actions — generous 52px tap targets */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <button
              onClick={onStartFarm}
              className="min-h-[52px] px-6 py-3.5 rounded-xl bg-forest hover:bg-forest-light text-paper font-semibold text-base flex items-center justify-center gap-2.5 transition-colors active:scale-[0.99]"
            >
              <Mic className="w-5 h-5 text-harvest-amber" />
              <span>{t('btnSpeak')}</span>
            </button>

            <button
              onClick={onScanClick}
              className="min-h-[52px] px-6 py-3.5 rounded-xl bg-paper-card border border-paper-dark hover:border-forest text-forest font-semibold text-base flex items-center justify-center gap-2.5 transition-colors active:scale-[0.99]"
            >
              <Camera className="w-5 h-5 text-leaf" />
              <span>{t('btnScanCrop')}</span>
            </button>
          </div>
        </div>

        {/* Right: Clean editorial farm photo card (no dark border or laser gimmick) */}
        <div className="lg:col-span-5">
          <button
            type="button"
            onClick={onScanClick}
            className="w-full text-left bg-paper-card rounded-2xl overflow-hidden border border-paper-dark shadow-soft-natural card-interactive group"
          >
            <div className="h-52 sm:h-64 w-full overflow-hidden bg-paper-muted">
              <img
                src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=1000&q=80"
                alt="Jharkhand paddy field"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-charcoal-muted">
                  {t('heroLiveCheck')}
                </p>
                <p className="text-sm font-bold text-forest truncate mt-0.5">
                  {t('heroLiveSub')}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-leaf-pale text-forest flex items-center justify-center shrink-0 group-hover:bg-forest group-hover:text-paper transition-colors">
                <ChevronRight className="w-5 h-5" />
              </div>
            </div>
          </button>
        </div>

      </div>
    </section>
  );
};
