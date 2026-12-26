import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import {
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Minus,
  Landmark,
  Volume2,
  Share2,
  ExternalLink,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';

const MANDI_RATES = [
  { crop: 'Paddy (Common)', hi: 'धान (सामान्य)', unit: '₹ / Quintal', price: 2300, change: '+60', trend: 'up', mandi: 'Ranchi (Pandra)' },
  { crop: 'Tomato (Hybrid)', hi: 'टमाटर (हाइब्रिड)', unit: '₹ / Quintal', price: 1850, change: '+120', trend: 'up', mandi: 'Khunti' },
  { crop: 'Maize (Yellow)', hi: 'मक्का (पीला)', unit: '₹ / Quintal', price: 2150, change: '+25', trend: 'up', mandi: 'Hazaribagh' },
  { crop: 'Arhar / Tur Dal', hi: 'अरहर दाल', unit: '₹ / Quintal', price: 7550, change: '0', trend: 'flat', mandi: 'Gumla' },
  { crop: 'Mustard Seed', hi: 'सरसों', unit: '₹ / Quintal', price: 5650, change: '-40', trend: 'down', mandi: 'Palamu' },
  { crop: 'Lac (Kusumi)', hi: 'लाख (कुसुमी)', unit: '₹ / Kg', price: 520, change: '+18', trend: 'up', mandi: 'Khunti / Bundu' },
];

const SCHEMES = [
  {
    id: 'pm-kisan',
    title: 'PM-KISAN Samman Nidhi',
    benefit: '₹6,000 / year (3 installments)',
    eligibility: 'All landholding farmer families with Aadhaar-linked bank account.',
    docs: 'Aadhaar, Land record (Khatiyan), Bank passbook',
    url: 'https://pmkisan.gov.in/',
  },
  {
    id: 'kcc',
    title: 'Kisan Credit Card (KCC)',
    benefit: 'Low-interest crop loan (4% effective)',
    eligibility: 'Owner cultivators, tenant farmers, and SHG members.',
    docs: 'Aadhaar, PAN, Land record, Passport photo',
    url: 'https://www.myscheme.gov.in/schemes/kcc',
  },
  {
    id: 'brfby',
    title: 'Birsa Pradhan Mantri Fasal Bima',
    benefit: 'Crop loss insurance protection',
    eligibility: 'Farmers growing notified Kharif/Rabi crops in Jharkhand.',
    docs: 'Sowing certificate, Bank details, Aadhaar',
    url: 'https://pmfby.gov.in/',
  },
  {
    id: 'jhr-seed',
    title: 'Jharkhand Subsidy Seed & Fertilizer',
    benefit: '50% subsidy via Block Krishi Kendra',
    eligibility: 'Registered Jharkhand farmers via Jharkhand Krishi portal.',
    docs: 'Farmer registration ID, Aadhaar, Mobile number',
    url: 'https://jharbhoomi.jharkhand.gov.in/',
  },
];

const CROP_CALENDAR = [
  { stage: 'Land Prep & Soil Test', window: 'May – Jun', tip: 'Add vermicompost / lime if red soil pH < 6.0.' },
  { stage: 'Kharif Sowing (Paddy / Maize)', window: 'Jun – Jul', tip: 'Use Swarna Sub-1 or Birsa Maize seeds with recommended spacing.' },
  { stage: 'Weeding & Disease Watch', window: 'Aug – Sep', tip: 'Check lower leaves for blight during high humidity.' },
  { stage: 'Harvest & Storage', window: 'Oct – Nov', tip: 'Sun-dry grain to <14% moisture before storing.' },
];

export const MarketAndSchemes = () => {
  const { lang, playAudioResponse, isPlayingAudio } = useLanguage();
  const { profile } = useFarm();
  const [subTab, setSubTab] = useState('mandi'); // 'mandi' | 'schemes' | 'calendar'
  const [rates, setRates] = useState(MANDI_RATES);
  const [isLiveRates, setIsLiveRates] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/mandi-prices?district=${encodeURIComponent(profile.district || '')}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.isLive && Array.isArray(data.records) && data.records.length > 0) {
          setRates(data.records);
          setIsLiveRates(true);
        }
      })
      .catch(() => {
        // Silently keep indicative reference rates when offline or unconfigured
      });
    return () => {
      active = false;
    };
  }, [profile.district]);

  const handleShareRates = () => {
    const lines = rates.map((r) => `• ${r.crop}: ₹${r.price} (${r.mandi})`).join('\n');
    const msg = `📊 ADISETU Jharkhand Mandi Rates (${isLiveRates ? 'Live' : 'Reference'})\n${lines}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSpeakScheme = (scheme) => {
    const text =
      lang === 'hi'
        ? `${scheme.title}: लाभ ${scheme.benefit}। पात्रता: ${scheme.eligibility}`
        : `${scheme.title}. Benefit: ${scheme.benefit}. Eligibility: ${scheme.eligibility}`;
    playAudioResponse(text, lang === 'hi' ? 'hi' : 'en');
  };

  return (
    <section className="py-6 sm:py-8 max-w-5xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="text-center space-y-2">
        <span className="text-xs font-black uppercase tracking-widest text-harvest bg-harvest-pale px-3 py-1 rounded-full">
          Mandi • Govt Schemes • Crop Calendar
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-forest">
          Market Prices & Farmer Support
        </h2>
        <p className="text-sm sm:text-base text-charcoal-muted max-w-xl mx-auto">
          Reference rates for Jharkhand mandis, active government schemes, and seasonal tasks for {profile.crop}.
        </p>
      </div>

      {/* Sub-navigation pills */}
      <div className="flex flex-wrap justify-center gap-2 bg-paper-muted p-1.5 rounded-2xl border border-paper-dark w-fit mx-auto">
        {[
          { id: 'mandi', label: 'Mandi Rates', icon: IndianRupee },
          { id: 'schemes', label: 'Govt Schemes', icon: Landmark },
          { id: 'calendar', label: 'Crop Calendar', icon: CalendarDays },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                active ? 'bg-paper-card text-forest shadow-soft-natural' : 'text-charcoal-muted hover:text-forest'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-harvest' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Mandi Rates */}
      {subTab === 'mandi' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-charcoal-muted flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${isLiveRates ? 'bg-leaf-pale text-leaf' : 'bg-harvest-pale text-harvest'}`}>
                {isLiveRates ? 'Live Agmarknet' : 'Reference Rates'}
              </span>
              <span>
                {isLiveRates
                  ? `Showing live Jharkhand mandi rates for ${profile.district}.`
                  : 'Indicative reference prices — add DATA_GOV_API_KEY on server for live Agmarknet rates.'}
              </span>
            </p>
            <button
              onClick={handleShareRates}
              className="px-3.5 py-2 rounded-xl bg-leaf hover:bg-forest text-paper text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share on WhatsApp</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rates.map((item) => {
              const TrendIcon =
                item.trend === 'up' ? TrendingUp : item.trend === 'down' ? TrendingDown : Minus;
              const trendClass =
                item.trend === 'up'
                  ? 'text-leaf bg-leaf-pale'
                  : item.trend === 'down'
                  ? 'text-rose-600 bg-rose-50'
                  : 'text-charcoal-muted bg-paper-muted';
              return (
                <div
                  key={item.crop}
                  className="bg-paper-card rounded-2xl p-5 border border-paper-dark shadow-xs space-y-3 card-interactive"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-forest">{item.crop}</h3>
                      <p className="text-xs text-charcoal-muted font-medium">{item.hi}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-full ${trendClass}`}>
                      <TrendIcon className="w-3 h-3" />
                      {item.change}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between pt-2 border-t border-paper-dark/40">
                    <span className="text-2xl font-black text-forest">₹{item.price}</span>
                    <span className="text-xs font-bold text-charcoal-muted">{item.unit}</span>
                  </div>
                  <p className="text-[11px] font-bold text-harvest uppercase tracking-wide">
                    📍 {item.mandi}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Govt Schemes */}
      {subTab === 'schemes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fadeIn">
          {SCHEMES.map((scheme) => (
            <div
              key={scheme.id}
              className="bg-paper-card rounded-3xl p-5 sm:p-6 border border-paper-dark shadow-soft-natural flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase text-leaf bg-leaf-pale px-2.5 py-0.5 rounded-full">
                    {scheme.benefit}
                  </span>
                  <button
                    onClick={() => handleSpeakScheme(scheme)}
                    className="p-1.5 rounded-lg bg-paper hover:bg-harvest-pale text-forest transition-colors"
                    title="Listen"
                  >
                    <Volume2 className={`w-4 h-4 text-harvest ${isPlayingAudio ? 'animate-pulse' : ''}`} />
                  </button>
                </div>
                <h3 className="text-lg font-extrabold text-forest">{scheme.title}</h3>
                <p className="text-xs text-charcoal leading-relaxed font-medium">
                  <strong>Eligibility:</strong> {scheme.eligibility}
                </p>
                <p className="text-xs text-charcoal-muted">
                  <strong>Documents:</strong> {scheme.docs}
                </p>
              </div>

              <a
                href={scheme.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-paper text-xs font-bold transition-colors"
              >
                <span>Official Portal</span>
                <ExternalLink className="w-3.5 h-3.5 text-harvest-amber" />
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Crop Calendar */}
      {subTab === 'calendar' && (
        <div className="bg-paper-card rounded-3xl p-5 sm:p-8 border border-paper-dark shadow-soft-natural space-y-5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-paper-dark/60 pb-3">
            <h3 className="text-lg font-extrabold text-forest">
              Seasonal Checklist • {profile.crop} ({profile.district})
            </h3>
            <span className="text-xs font-bold text-leaf bg-leaf-pale px-2.5 py-1 rounded-full">
              {profile.landSize} Acres
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CROP_CALENDAR.map((step, i) => (
              <div key={i} className="p-4 rounded-2xl bg-paper border border-paper-dark flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-forest text-harvest-amber flex items-center justify-center shrink-0 font-black text-xs">
                  {i + 1}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-forest">{step.stage}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-harvest">
                    <CheckCircle2 className="w-3 h-3" />
                    {step.window}
                  </span>
                  <p className="text-xs text-charcoal-muted leading-relaxed">{step.tip}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

