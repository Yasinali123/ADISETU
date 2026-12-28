import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Home, Camera, Mic, Compass, CloudSun } from 'lucide-react';

export const BottomNav = ({ activeTab, setActiveTab }) => {
  const { t } = useLanguage();

  const NavBtn = ({ id, icon: Icon, label }) => {
    const isActive = activeTab === id;
    return (
      <button
        onClick={() => setActiveTab(id)}
        className={`flex flex-col items-center justify-center gap-0.5 w-16 py-1 rounded-xl transition-all active:scale-95 ${
          isActive ? 'text-forest font-bold' : 'text-charcoal-muted hover:text-forest'
        }`}
      >
        <div
          className={`px-3 py-1 rounded-full transition-colors ${
            isActive ? 'bg-leaf-pale text-forest' : 'bg-transparent'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-[11px] leading-tight truncate max-w-[64px]">
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-paper-card/95 backdrop-blur-lg border-t border-paper-dark px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-elevated-farm"
    >
      <div className="flex items-end justify-around max-w-md mx-auto relative">
        <NavBtn id="home" icon={Home} label={t('navHome')} />
        <NavBtn id="scan" icon={Camera} label={t('navScan')} />

        {/* Elevated Center Voice Button */}
        <div className="relative -top-4 flex flex-col items-center gap-0.5">
          <button
            onClick={() => setActiveTab('voice')}
            aria-label={t('btnSpeak')}
            className={`w-14 h-14 rounded-full flex items-center justify-center border-4 border-paper transition-all active:scale-95 ${
              activeTab === 'voice'
                ? 'bg-harvest-amber text-forest-dark shadow-glow-harvest ring-4 ring-harvest-amber/25 scale-105'
                : 'bg-forest text-harvest-amber shadow-glow-mic hover:scale-105'
            }`}
          >
            <Mic className="w-6 h-6" />
          </button>
          <span className={`text-[10px] leading-none font-extrabold truncate max-w-[68px] ${activeTab === 'voice' ? 'text-forest' : 'text-forest/80'}`}>
            {t('btnSpeak')}
          </span>
        </div>

        <NavBtn id="recommend" icon={Compass} label={t('navRecommend')} />
        <NavBtn id="weather" icon={CloudSun} label={t('navWeather')} />
      </div>
    </nav>
  );
};
