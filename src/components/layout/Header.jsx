import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { Search, Globe, Bell, Menu, Sprout, ChevronDown, Mic } from 'lucide-react';

export const Header = ({ setActiveTab, setIsAdminMode, onOpenAuth, onOpenMobileMenu }) => {
  const { lang, setLang, t } = useLanguage();
  const { user } = useFarm();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.toLowerCase().trim();
    if (!q) return;
    setIsAdminMode(false);
    if (q.includes('scan') || q.includes('leaf') || q.includes('disease') || q.includes('पत्ती') || q.includes('रोग')) {
      setActiveTab('scan');
    } else if (q.includes('weather') || q.includes('rain') || q.includes('मौसम') || q.includes('बारिश')) {
      setActiveTab('weather');
    } else if (q.includes('soil') || q.includes('mitti') || q.includes('मिट्टी')) {
      setActiveTab('soil');
    } else if (q.includes('mandi') || q.includes('price') || q.includes('scheme') || q.includes('मंडी')) {
      setActiveTab('market');
    } else if (q.includes('crop') || q.includes('dhan') || q.includes('धान') || q.includes('फसल')) {
      setActiveTab('recommend');
    } else if (q.includes('history') || q.includes('journal') || q.includes('डायरी')) {
      setActiveTab('history');
    } else {
      setActiveTab('voice');
    }
    setSearchQuery('');
  };

  const userDisplay = user?.email ? user.email.split('@')[0] : t('labelFarmer');
  const userInitial = userDisplay.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-paper-dark/70">
      <div className="px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile menu + Brand OR Desktop Search Bar */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl bg-paper-card border border-paper-dark text-forest shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('home');
              setIsAdminMode(false);
            }}
            className="lg:hidden flex items-center gap-2 shrink-0"
          >
            <div className="w-8 h-8 rounded-xl bg-forest text-harvest-amber flex items-center justify-center">
              <Sprout className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-base text-forest tracking-tight">
              {t('brandName')}
            </span>
          </button>

          <form onSubmit={handleSearch} className="hidden md:flex items-center flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-forest/60 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'बोलें या खोजें... (जैसे धान की सलाह)'
                  : lang === 'sat'
                    ? 'ᱨᱚᱲ ᱢᱮ ᱥᱮ ᱥᱮᱸᱫᱽᱨᱟ ᱢᱮ...'
                    : 'Speak or search... (e.g. paddy advice)'
              }
              className="w-full pl-10 pr-11 py-2 rounded-full bg-paper-card border border-paper-dark text-sm text-forest placeholder-charcoal-muted/70 focus:outline-none focus:border-forest transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                setIsAdminMode(false);
                setActiveTab('voice');
              }}
              aria-label={t('btnSpeak')}
              title={t('btnSpeak')}
              className="absolute right-1.5 w-7 h-7 rounded-full bg-harvest-amber hover:bg-harvest text-forest-dark flex items-center justify-center transition-colors"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Right: Language dropdown + Bell + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Desktop Language Selector */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-paper-card border border-paper-dark text-xs font-bold text-forest">
            <Globe className="w-3.5 h-3.5 text-forest shrink-0" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label={t('labelLanguage')}
              className="bg-transparent focus:outline-none cursor-pointer pr-1 font-bold text-forest"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="sat">ᱥᱟᱱᱛᱟᱲᱤ</option>
              {import.meta.env?.VITE_ENABLE_KURUKH === 'true' && (
                <option value="kru">कुड़ुख़</option>
              )}
            </select>
          </div>

          {/* Notification Bell -> Weather */}
          <button
            type="button"
            onClick={() => {
              setIsAdminMode(false);
              setActiveTab('weather');
            }}
            aria-label="Weather alerts"
            className="relative p-2 rounded-full bg-paper-card border border-paper-dark text-forest hover:bg-paper-muted transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-harvest-amber" />
          </button>

          {/* Profile / Sign In */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="flex items-center gap-2 pl-1 pr-2 sm:pr-3 py-1 rounded-full bg-paper-card border border-paper-dark hover:border-forest transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-forest text-paper text-xs font-black flex items-center justify-center shrink-0">
              {userInitial}
            </span>
            <span className="hidden sm:inline text-xs font-bold text-forest max-w-[100px] truncate">
              {userDisplay}
            </span>
            <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-charcoal-muted" />
          </button>
        </div>
      </div>

      {/* Dedicated Mobile Language Strip */}
      <div className="sm:hidden px-3 pb-2.5">
        <div
          className={`grid ${import.meta.env?.VITE_ENABLE_KURUKH === 'true' ? 'grid-cols-4' : 'grid-cols-3'
            } bg-paper-card p-1 rounded-xl border border-paper-dark`}
        >
          {[
            { code: 'en', label: 'English' },
            { code: 'hi', label: 'हिन्दी' },
            { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ' },
            ...(import.meta.env?.VITE_ENABLE_KURUKH === 'true'
              ? [{ code: 'kru', label: 'कुड़ुख़' }]
              : []),
          ].map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLang(opt.code)}
              className={`py-1 rounded-lg text-xs font-bold transition-all ${lang === opt.code
                  ? 'bg-forest text-paper shadow-xs'
                  : 'text-charcoal-muted hover:text-forest'
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
