import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import sidebarFarmImg from '../../assets/sidebar-farm.jpg';
import {
  Sprout,
  Home,
  ScanLine,
  MessageSquareText,
  CloudSun,
  Layers,
  Warehouse,
  User,
  Settings,
  Headphones,
  IndianRupee,
  Mic,
  X,
} from 'lucide-react';

export const Sidebar = ({
  activeTab,
  setActiveTab,
  isAdminMode,
  setIsAdminMode,
  onOpenAuth,
  mobileOpen,
  setMobileOpen,
}) => {
  const { t } = useLanguage();

  const navItems = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'scan', label: t('navScan'), icon: ScanLine },
    { id: 'recommend', label: t('navRecommend'), icon: MessageSquareText },
    { id: 'weather', label: t('navWeather'), icon: CloudSun },
    { id: 'soil', label: t('navSoil'), icon: Layers },
    { id: 'history', label: t('navHistory'), icon: Warehouse },
    { id: 'market', label: t('navMarket'), icon: IndianRupee },
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    setIsAdminMode(false);
    setMobileOpen(false);
  };

  const renderContent = () => (
    <div className="relative flex flex-col h-full bg-forest text-paper select-none overflow-hidden">
      {/* Seamless Forest Green Farm & Tractor Illustration at Bottom */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] z-0 overflow-hidden">
        <img
          src={sidebarFarmImg}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-bottom opacity-95"
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-forest via-forest/70 to-transparent" />
      </div>

      {/* Brand Block */}
      <div className="relative z-10 px-5 pt-6 pb-5 flex items-center justify-between lg:justify-center lg:flex-col lg:text-center border-b border-forest-light/40">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center lg:flex-col gap-2.5 group"
        >
          <div className="w-11 h-11 rounded-2xl bg-forest-light border border-harvest-amber/30 flex items-center justify-center text-harvest-amber transition-transform group-hover:scale-105">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight text-paper leading-none">
              {t('brandName')}
            </p>
            <p className="text-[10px] text-paper/70 font-medium mt-1 max-w-[160px] leading-snug">
              {t('brandTagline')}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-paper/80 hover:bg-forest-light"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="relative z-10 flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
        {/* Primary Voice-First Action */}
        <button
          type="button"
          onClick={() => handleSelect('voice')}
          className={`w-full mb-3 flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-extrabold transition-all shadow-sm active:scale-[0.98] ${
            !isAdminMode && activeTab === 'voice'
              ? 'bg-harvest-amber text-forest-dark ring-2 ring-harvest-amber/40'
              : 'bg-harvest-amber hover:bg-harvest text-forest-dark'
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-forest text-harvest-amber flex items-center justify-center shrink-0">
            <Mic className="w-4 h-4" />
          </span>
          <span className="truncate">{t('btnSpeak')}</span>
        </button>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = !isAdminMode && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-leaf text-paper shadow-xs'
                  : 'text-paper/80 hover:text-paper hover:bg-forest-light/70'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-paper text-forest' : 'text-paper/80'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-forest-light/40 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAuth();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-paper/80 hover:text-paper hover:bg-forest-light/70 transition-all"
          >
            <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </span>
            <span className="truncate">{t('btnSignIn')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !isAdminMode;
              setIsAdminMode(next);
              setActiveTab(next ? 'admin' : 'home');
              setMobileOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              isAdminMode
                ? 'bg-harvest text-forest-dark font-bold'
                : 'text-paper/80 hover:text-paper hover:bg-forest-light/70'
            }`}
          >
            <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </span>
            <span className="truncate">
              {isAdminMode ? t('btnSwitchFarmer') : t('labelAdmin')}
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom Help Card */}
      <div className="relative z-10 p-3 border-t border-paper/10 bg-forest-dark/35 backdrop-blur-[2px]">
        <a
          href="tel:18001801551"
          className="flex items-center gap-3 p-3 rounded-xl bg-forest-light/80 hover:bg-forest-light border border-paper/10 transition-colors"
        >
          <div className="w-9 h-9 rounded-xl bg-harvest-amber/20 text-harvest-amber flex items-center justify-center shrink-0">
            <Headphones className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-paper/75 leading-tight truncate">
              {t('footerHelplineTitle')}
            </p>
            <p className="text-xs font-extrabold text-harvest-amber mt-0.5 truncate">
              1800-180-1551
            </p>
          </div>
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Full-Height Sidebar */}
      <aside className="hidden lg:block w-[232px] fixed inset-y-0 left-0 border-r border-forest-dark/20 z-30">
        {renderContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] flex animate-fadeIn">
          <div
            className="fixed inset-0 bg-forest-dark/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-[264px] max-w-[82vw] h-full shadow-2xl z-10">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
};

