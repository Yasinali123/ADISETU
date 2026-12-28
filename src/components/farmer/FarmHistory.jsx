import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import {
  PlusCircle,
  Sprout,
  Droplets,
  Camera,
  CloudSun,
  CheckCircle,
  Trash2,
  Share2,
  Download,
  FlaskConical,
} from 'lucide-react';
import { downloadAdviceList, buildWhatsAppListText } from '../../utils/extractRecommendations';

const ICON_BY_TYPE = {
  weather: { Icon: CloudSun, badge: 'bg-harvest-pale border-harvest text-harvest' },
  scan: { Icon: Camera, badge: 'bg-leaf-pale border-leaf text-forest' },
  irrigation: { Icon: Droplets, badge: 'bg-paper-muted border-paper-dark text-forest' },
  soil: { Icon: Sprout, badge: 'bg-paper-muted border-paper-dark text-forest' },
  note: { Icon: CheckCircle, badge: 'bg-harvest-pale border-harvest text-forest' },
};

export const FarmHistory = () => {
  const { t } = useLanguage();
  const {
    history,
    addHistoryEntry,
    removeHistoryEntry,
    profile,
    location,
    savedInputs,
    removeSavedItem,
    clearSavedItems,
  } = useFarm();

  const [showForm, setShowForm] = useState(false);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryType, setEntryType] = useState('note');

  const handleAddEntry = (e) => {
    e.preventDefault();
    if (!entryTitle.trim()) return;

    const tagMap = {
      note: 'Farmer Journal',
      irrigation: 'Field Action',
      soil: 'Soil Care',
      scan: 'Crop Check',
      weather: 'Weather Note',
    };

    const emojiMap = {
      note: '📝',
      irrigation: '💧',
      soil: '🌱',
      scan: '📷',
      weather: '🌦️',
    };

    addHistoryEntry({
      tag: tagMap[entryType] || 'Farmer Journal',
      type: entryType,
      title: `${emojiMap[entryType] || '📝'} ${entryTitle.trim()}`,
      desc: entryDesc.trim() || `Logged for ${profile.crop} in ${profile.district}.`,
    });

    setEntryTitle('');
    setEntryDesc('');
    setEntryType('note');
    setShowForm(false);
  };

  const handleShare = (item) => {
    const text = `🌾 ADISETU Farm Log (${item.dateLabel})\n${item.title}\n${item.desc}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="py-6 sm:py-8 max-w-4xl mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-paper-dark pb-5">
        <div>
          <span className="text-xs font-black uppercase tracking-widest text-harvest bg-harvest-pale px-3 py-1 rounded-full">
            Saved Automatically on Device
          </span>
          <h2 className="text-3xl font-black text-forest mt-1.5">
            {t('historyTitle')}
          </h2>
          <p className="text-sm text-charcoal-muted mt-1">
            {t('historySub')}
          </p>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="px-5 py-3 rounded-2xl bg-forest hover:bg-forest-light text-paper font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-4 h-4 text-harvest-amber" />
          <span>{t('addTimelineBtn')}</span>
        </button>
      </div>

      {/* Saved Medicines & Fertilizers List */}
      <div className="bg-paper-card rounded-3xl p-5 sm:p-6 border border-paper-dark shadow-soft-natural space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-paper-dark/60 pb-3">
          <div>
            <h3 className="text-lg font-black text-forest flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-harvest" />
              <span>Saved Medicines & Fertilizers ({savedInputs.length})</span>
            </h3>
            <p className="text-xs text-charcoal-muted mt-0.5">
              Items you save from Voice Advisory or Crop Scanner appear here for shopping or download.
            </p>
          </div>

          {savedInputs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadAdviceList(savedInputs, {
                    location: location?.displayName || `${profile.district}, Jharkhand`,
                    crop: profile.crop,
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-forest hover:bg-forest-light text-paper text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-harvest-amber" />
                <span>Download List</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const text = buildWhatsAppListText(savedInputs, {
                    location: location?.displayName || `${profile.district}, Jharkhand`,
                  });
                  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                }}
                className="px-3.5 py-2 rounded-xl bg-leaf hover:bg-forest text-paper text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={clearSavedItems}
                className="px-3 py-2 rounded-xl bg-paper border border-paper-dark text-charcoal-muted hover:text-forest text-xs font-bold transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {savedInputs.length === 0 ? (
          <p className="text-xs text-charcoal-muted text-center py-4">
            No medicines or fertilizers saved yet. Ask a farming question by voice or scan a crop leaf, then tap <strong>Save List</strong>.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedInputs.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-paper border border-paper-dark flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        item.category === 'fertilizer'
                          ? 'bg-leaf-pale text-forest'
                          : 'bg-harvest-pale text-forest'
                      }`}
                    >
                      {item.category === 'fertilizer' ? 'Fertilizer' : 'Medicine'}
                    </span>
                    <span className="text-[10px] font-semibold text-charcoal-muted">
                      {item.dateLabel}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-forest leading-snug">{item.name}</p>
                  {item.dosageHint && (
                    <p className="text-xs font-bold text-leaf">Ref dose: {item.dosageHint}</p>
                  )}
                  <p className="text-[11px] text-charcoal-muted truncate">{item.source}</p>
                </div>

                <button
                  type="button"
                  onClick={() => removeSavedItem(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="p-1.5 rounded-lg text-charcoal-muted hover:text-forest hover:bg-paper-muted shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {history.length === 0 ? (
        <div className="bg-paper-card rounded-3xl p-10 border border-paper-dark text-center space-y-3">
          <Sprout className="w-10 h-10 text-leaf mx-auto" />
          <p className="text-base font-extrabold text-forest">No farm logs yet</p>
          <p className="text-xs text-charcoal-muted">
            Scan a crop leaf or tap "{t('addTimelineBtn')}" to start your timeline.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 border-l-4 border-leaf/40 space-y-6">
          {history.map((item) => {
            const meta = ICON_BY_TYPE[item.type] || ICON_BY_TYPE.note;
            const IconComp = meta.Icon;
            return (
              <div key={item.id} className="relative group">
                <div className="absolute -left-[35px] sm:-left-[43px] top-1 w-9 h-9 rounded-full bg-forest text-harvest-amber flex items-center justify-center border-4 border-paper shadow-md">
                  <IconComp className="w-4 h-4" />
                </div>

                <div className="bg-paper-card rounded-3xl p-5 sm:p-6 border border-paper-dark shadow-soft-natural space-y-2 hover:border-leaf transition-all">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase text-harvest">
                      {item.dateLabel || item.month || 'Recent'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                        {item.tag}
                      </span>
                      <button
                        onClick={() => handleShare(item)}
                        title="Share on WhatsApp"
                        className="p-1.5 rounded-lg text-charcoal-muted hover:text-leaf hover:bg-leaf-pale transition-colors"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => removeHistoryEntry(item.id)}
                        title="Delete log"
                        className="p-1.5 rounded-lg text-charcoal-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-lg font-black text-forest">{item.title}</h3>
                  <p className="text-sm text-charcoal leading-relaxed font-medium">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Log Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-forest-dark/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-paper-card rounded-3xl p-6 sm:p-8 max-w-md w-full border border-paper-dark shadow-elevated-farm space-y-4 animate-fadeIn">
            <h3 className="text-xl font-black text-forest">Log Farm Activity</h3>

            <form onSubmit={handleAddEntry} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-forest uppercase block mb-1">Type</label>
                <select
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value)}
                  className="w-full p-3 rounded-xl bg-paper border border-paper-dark text-sm font-semibold focus:outline-none"
                >
                  <option value="note">General Note</option>
                  <option value="irrigation">Irrigation / Watering</option>
                  <option value="soil">Soil / Fertilizer</option>
                  <option value="scan">Crop Check / Spray</option>
                  <option value="weather">Weather Observation</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-forest uppercase block mb-1">Activity Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sown Rabi Mustard seeds"
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  className="w-full p-3 rounded-xl bg-paper border border-paper-dark text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-forest uppercase block mb-1">Details / Notes</label>
                <textarea
                  rows={3}
                  placeholder="Notes on fertilizer used, weather conditions, etc..."
                  value={entryDesc}
                  onChange={(e) => setEntryDesc(e.target.value)}
                  className="w-full p-3 rounded-xl bg-paper border border-paper-dark text-sm font-semibold focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-xl bg-paper border border-paper-dark text-xs font-bold text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-forest text-paper text-xs font-bold shadow-md hover:bg-forest-light"
                >
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
