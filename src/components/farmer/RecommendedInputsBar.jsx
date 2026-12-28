import React, { useState } from 'react';
import { Bookmark, Check, Download, FlaskConical, Sprout } from 'lucide-react';
import { useFarm } from '../../context/FarmContext';
import { downloadAdviceList } from '../../utils/extractRecommendations';

export const RecommendedInputsBar = ({ items = [], source = 'AI Advisory', dark = false }) => {
  const { saveRecommendedItems, profile, location } = useFarm();
  const [saved, setSaved] = useState(false);

  if (!Array.isArray(items) || items.length === 0) return null;

  const handleSave = () => {
    saveRecommendedItems(items, source);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleDownload = () => {
    downloadAdviceList(items, {
      location: location?.displayName || `${profile.district}, Jharkhand`,
      crop: profile.crop,
    });
  };

  return (
    <div
      className={`mt-3 rounded-xl p-3 border space-y-2.5 ${
        dark
          ? 'bg-forest-light/80 border-paper/15 text-paper'
          : 'bg-paper border-paper-dark text-forest'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={`text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
            dark ? 'text-harvest-amber' : 'text-forest'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          <span>Suggested Medicines & Fertilizers ({items.length})</span>
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSave}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              saved
                ? 'bg-leaf text-paper'
                : dark
                ? 'bg-harvest-amber hover:bg-harvest text-forest-dark'
                : 'bg-forest hover:bg-forest-light text-paper'
            }`}
          >
            {saved ? <Check className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
            <span>{saved ? 'Saved' : 'Save List'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
              dark
                ? 'bg-forest border-paper/20 text-paper hover:bg-forest-subtle'
                : 'bg-paper-card border-paper-dark text-forest hover:border-forest'
            }`}
          >
            <Download className="w-3 h-3" />
            <span>Download</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item.key || item.name}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              dark
                ? 'bg-forest-dark/60 text-paper border border-paper/10'
                : item.category === 'fertilizer'
                ? 'bg-leaf-pale text-forest'
                : 'bg-harvest-pale text-forest'
            }`}
          >
            {item.category === 'fertilizer' ? (
              <Sprout className="w-3 h-3 shrink-0" />
            ) : (
              <FlaskConical className="w-3 h-3 shrink-0" />
            )}
            <span>{item.name}</span>
            {item.dosageHint && (
              <span className="opacity-75 font-bold">({item.dosageHint})</span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
};
