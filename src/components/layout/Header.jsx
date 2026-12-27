import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { AuthModal } from '../auth/AuthModal';
import {
  Sprout,
  Mic,
  ShieldCheck,
  UserCheck,
  Menu,
  X,
  Globe,
  ChevronDown,
  Home,
  Camera,
  Compass,
  CloudSun,
  Layers,
  BookOpen,
  MapPin,
  History,
  IndianRupee,
  LogIn,
  Cloud
} from 'lucide-react';

export const Header = ({ activeTab, setActiveTab, isAdminMode, setIsAdminMode }) => {
  const { lang, setLang, t } = useLanguage();
  const { user, syncStatus } = useFarm();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const moreRef = useRef(null);

  const primaryNav = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'scan', label: t('navScan'), icon: Camera },
    { id: 'recommend', label: t('navRecommend'), icon: Compass },
    { id: 'weather', label: t('navWeather'), icon: CloudSun },
  ];

  const moreNav = [
    { id: 'market', label: t('navMarket'), desc: t('navMarketDesc'), icon: IndianRupee },
    { id: 'soil', label: t('navSoil'), desc: t('navSoilDesc'), icon: Layers },
    { id: 'knowledge', label: t('navKnowledge'), desc: t('navKnowledgeDesc'), icon: BookOpen },
    { id: 'map', label: t('navMap'), desc: t('navMapDesc'), icon: MapPin },
    { id: 'history', label: t('navHistory'), desc: t('navHistoryDesc'), icon: History },
  ];

  const allNavItems = [...primaryNav, ...moreNav];
  const isMoreActive = !isAdminMode && moreNav.some((item) => item.id === activeTab);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigateTo = (id) => {
    setActiveTab(id);
    setIsAdminMode(false);
    setMoreMenuOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-paper/95 backdrop-blur-md border-b border-paper-dark/60 shadow-xs transition-all">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-[72px] gap-2">

          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer group shrink-0 text-left min-w-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-forest flex items-center justify-center text-harvest-amber shadow-soft-natural group-hover:scale-105 transition-transform shrink-0">
              <Sprout className="w-5 h-5" />
            </div>

            <div className="flex flex-col justify-center min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-xl text-forest tracking-tight leading-none truncate">
                  {t('brandName')}
                </span>
                <span className="hidden sm:inline-flex bg-harvest-pale text-harvest text-[10px] uppercase font-black px-2 py-0.5 rounded-full border border-harvest/30">
                  {t('brandBadge')}
                </span>
              </div>
              <p className="text-[11px] text-charcoal-muted hidden xl:block font-medium mt-0.5">
                {t('brandTagline')}
              </p>
            </div>
          </button>

          {/* Desktop Navigation: Clean 4 Primary + More Dropdown */}
          <nav className="hidden lg:flex items-center gap-1 bg-paper-muted/85 p-1.5 rounded-2xl border border-paper-dark/60">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id && !isAdminMode;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-paper-card text-forest shadow-soft-natural'
                      : 'text-charcoal-muted hover:text-forest hover:bg-paper-card/60'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-harvest' : 'opacity-70'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* More Tools Dropdown */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isMoreActive || moreMenuOpen
                    ? 'bg-paper-card text-forest shadow-soft-natural'
                    : 'text-charcoal-muted hover:text-forest hover:bg-paper-card/60'
                }`}
              >
                <span>{t('navMoreTools')}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-paper-card rounded-2xl border border-paper-dark shadow-elevated-farm p-2 space-y-1 animate-fadeIn z-50">
                  {moreNav.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id && !isAdminMode;
                    return (
                      <button
                        key={item.id}
                        onClick={() => navigateTo(item.id)}
                        className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors ${
                          isActive
                            ? 'bg-leaf-pale text-forest'
                            : 'hover:bg-paper-muted text-charcoal'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-forest text-harvest-amber' : 'bg-paper text-forest border border-paper-dark'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-forest leading-tight">{item.label}</p>
                          <p className="text-[11px] text-charcoal-muted mt-0.5">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

            {/* Language Toggle (Desktop/Tablet row; mobile has dedicated slim row below so nothing overflows) */}
            <div className="hidden sm:flex items-center bg-paper-card p-1 rounded-xl border border-paper-dark shadow-xs">
              {[
                { code: 'en', label: 'EN', activeClass: 'bg-forest text-paper' },
                { code: 'hi', label: 'हिन्दी', activeClass: 'bg-forest text-paper' },
                { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ', activeClass: 'bg-harvest text-forest-dark' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all ${
                    lang === opt.code
                      ? `${opt.activeClass} shadow-xs`
                      : 'text-charcoal-muted hover:text-forest'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Primary Voice Trigger (Desktop/Tablet) */}
            <button
              onClick={() => navigateTo('voice')}
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-soft-natural transition-all active:scale-95 ${
                activeTab === 'voice' && !isAdminMode
                  ? 'bg-harvest text-forest-dark ring-2 ring-harvest/40'
                  : 'bg-forest hover:bg-forest-light text-paper'
              }`}
            >
              <Mic className={`w-3.5 h-3.5 ${activeTab === 'voice' && !isAdminMode ? 'text-forest-dark' : 'text-harvest-amber'}`} />
              <span>{t('btnSpeak')}</span>
            </button>

            {/* Cloud Sync / Account Button */}
            <button
              onClick={() => setAuthModalOpen(true)}
              title={user ? `Signed in as ${user.email}` : 'Sign in for cloud sync'}
              className={`p-2 sm:px-2.5 sm:py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                user
                  ? 'bg-leaf-pale border-leaf/40 text-forest'
                  : 'bg-paper-card border-paper-dark text-charcoal-muted hover:border-forest hover:text-forest'
              }`}
            >
              {user ? (
                <>
                  <Cloud className={`w-4 h-4 text-leaf ${syncStatus === 'syncing' ? 'animate-pulse' : ''}`} />
                  <span className="hidden xl:inline max-w-[90px] truncate">
                    {user.email?.split('@')[0]}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-harvest" />
                  <span className="hidden xl:inline">{t('btnSignIn')}</span>
                </>
              )}
            </button>

            {/* Farmer / Expert View Toggle */}
            <button
              onClick={() => {
                const nextAdmin = !isAdminMode;
                setIsAdminMode(nextAdmin);
                setActiveTab(nextAdmin ? 'admin' : 'home');
              }}
              title={isAdminMode ? 'Switch to Farmer View' : 'Switch to Expert Admin Panel'}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                isAdminMode
                  ? 'bg-harvest-pale border-harvest text-forest shadow-glow-harvest font-black'
                  : 'bg-paper-card border-paper-dark text-charcoal-muted hover:border-forest hover:text-forest'
              }`}
            >
              {isAdminMode ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-harvest" />
                  <span className="hidden xl:inline">{t('labelAdmin')}</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 text-leaf" />
                  <span className="hidden xl:inline">{t('labelFarmer')}</span>
                </>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-xl bg-paper-card border border-paper-dark text-forest hover:bg-paper-muted transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>
        </div>

        {/* Dedicated mobile language strip — prevents header horizontal overflow on 320px–430px phones */}
        <div className="sm:hidden pb-2.5 flex items-center justify-center">
          <div className="grid grid-cols-3 w-full bg-paper-card p-1 rounded-xl border border-paper-dark shadow-xs">
            {[
              { code: 'en', label: 'English', activeClass: 'bg-forest text-paper' },
              { code: 'hi', label: 'हिन्दी', activeClass: 'bg-forest text-paper' },
              { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ', activeClass: 'bg-harvest text-forest-dark' },
            ].map((opt) => (
              <button
                key={opt.code}
                onClick={() => setLang(opt.code)}
                className={`py-1.5 rounded-lg text-xs font-black text-center transition-all ${
                  lang === opt.code
                    ? `${opt.activeClass} shadow-xs`
                    : 'text-charcoal-muted hover:text-forest'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-paper-card border-b border-paper-dark px-4 py-4 space-y-3 shadow-elevated-farm animate-fadeIn">

          {/* Mobile Language Selector */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-paper border border-paper-dark">
            <span className="text-xs font-extrabold text-forest flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-harvest" />
              {t('labelLanguage')}
            </span>
            <div className="flex bg-paper-card p-1 rounded-xl border border-paper-dark">
              {[
                { code: 'en', label: 'EN', activeClass: 'bg-forest text-paper' },
                { code: 'hi', label: 'हिन्दी', activeClass: 'bg-forest text-paper' },
                { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ', activeClass: 'bg-harvest text-forest-dark' },
              ].map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                    lang === opt.code ? opt.activeClass : 'text-charcoal-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* All Tools Grid with Icons */}
          <div className="grid grid-cols-2 gap-2">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id && !isAdminMode;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`w-full text-left px-3 py-3 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
                    isActive
                      ? 'bg-forest text-paper shadow-xs'
                      : 'text-charcoal bg-paper hover:bg-paper-muted border border-paper-dark'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-harvest-amber' : 'text-leaf'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Expert Mode Switcher */}
          <button
            onClick={() => {
              const nextAdmin = !isAdminMode;
              setIsAdminMode(nextAdmin);
              setActiveTab(nextAdmin ? 'admin' : 'home');
              setMobileMenuOpen(false);
            }}
            className="w-full text-left px-4 py-3 rounded-2xl font-black text-xs bg-harvest-pale text-forest border border-harvest/40 flex items-center justify-between shadow-xs"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-harvest" />
              {isAdminMode ? t('btnSwitchFarmer') : t('btnSwitchAdmin')}
            </span>
            <span className="text-[10px] uppercase font-bold text-harvest bg-paper px-2 py-0.5 rounded-full">
              {isAdminMode ? t('labelFarmer') : t('labelAdmin')}
            </span>
          </button>

        </div>
      )}

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </header>
  );
};
