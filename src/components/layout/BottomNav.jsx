import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Home, Camera, Mic, Compass, CloudSun } from 'lucide-react';

export const BottomNav = ({ activeTab, setActiveTab }) => {
  const { t } = useLanguage();

  const items = [
    { id: 'home', icon: Home, label: t('navHome') },
    { id: 'scan', icon: Camera, label: t('navScan') },
    { id: 'voice', icon: Mic, label: t('btnSpeak') },
    { id: 'recommend', icon: Compass, label: t('navRecommend') },
    { id: 'weather', icon: CloudSun, label: t('navWeather') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-paper-card/98 backdrop-blur-md border-t border-paper-dark px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1 min-h-[48px] transition-colors ${
                isActive ? 'text-forest' : 'text-charcoal-muted'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-leaf-pale text-forest' : ''
                }`}
              >
                <Icon className={`w-5 h-5 ${item.id === 'voice' && isActive ? 'text-forest' : ''}`} />
              </span>
              <span className={`text-[11px] leading-none truncate max-w-[68px] ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
