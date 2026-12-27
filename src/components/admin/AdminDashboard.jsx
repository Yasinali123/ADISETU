import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useFarm } from '../../context/FarmContext';
import { ShieldCheck, Users, Camera, AlertTriangle, ArrowUpRight } from 'lucide-react';

export const AdminDashboard = () => {
  const { t } = useLanguage();
  const { history, profile, user, syncStatus } = useFarm();

  const [escalatedIds, setEscalatedIds] = useState([]);

  const realScanLogs = useMemo(() => {
    return history
      .filter((item) => item.type === 'scan' || item.type === 'weather' || item.type === 'note')
      .slice(0, 8)
      .map((item) => ({
        id: item.id.slice(0, 10).toUpperCase(),
        farmerName: user?.email ? user.email.split('@')[0] : 'Local Farmer',
        district: profile.district,
        crop: profile.crop,
        aiDetection: `${item.title} — ${item.desc}`,
        status: escalatedIds.includes(item.id)
          ? 'Escalated to KVK Officer'
          : item.type === 'scan'
          ? 'Synced • Reviewable'
          : item.tag || 'Logged',
        timestamp: item.dateLabel || 'Recent',
        rawId: item.id,
        canEscalate: item.type === 'scan' && !escalatedIds.includes(item.id),
      }));
  }, [history, profile, user, escalatedIds]);

  const totalScans = history.filter((item) => item.type === 'scan').length;
  const totalAlerts = history.filter((item) => item.type === 'weather').length;

  const handleEscalate = (rawId) => {
    setEscalatedIds((prev) => [...prev, rawId]);
  };

  return (
    <section className="py-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      
      {/* Top Banner Header */}
      <div className="bg-forest text-paper rounded-3xl p-6 sm:p-8 shadow-elevated-farm border-4 border-paper-card flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-harvest-amber animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-harvest-amber">
              Jharkhand Krishi Control Room • KVK Portal
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-paper mt-1">
            {t('adminTitle')}
          </h2>
          <p className="text-sm text-paper-muted mt-1 max-w-2xl">
            {t('adminSub')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-forest-light px-4 py-2 rounded-2xl border border-leaf-soft/30 text-xs font-bold text-paper">
            <span>24 Districts Synchronized</span>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className="bg-paper-card rounded-3xl p-6 border border-paper-dark shadow-soft-natural space-y-2">
          <div className="flex items-center justify-between text-charcoal-muted">
            <span className="text-xs font-bold uppercase">Account Status</span>
            <Users className="w-5 h-5 text-forest" />
          </div>
          <p className="text-2xl font-black text-forest truncate">{user ? 'Cloud Synced' : 'Local Device'}</p>
          <p className="text-[11px] font-bold text-leaf flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{syncStatus === 'synced' ? 'Supabase connected' : 'Offline-ready mode'}</span>
          </p>
        </div>

        {/* Metric 2 */}
        <div className="bg-paper-card rounded-3xl p-6 border border-paper-dark shadow-soft-natural space-y-2">
          <div className="flex items-center justify-between text-charcoal-muted">
            <span className="text-xs font-bold uppercase">Saved Crop Scans</span>
            <Camera className="w-5 h-5 text-leaf" />
          </div>
          <p className="text-3xl font-black text-forest">{totalScans}</p>
          <p className="text-[11px] font-bold text-harvest">Auto-saved from Crop Scanner</p>
        </div>

        {/* Metric 3 */}
        <div className="bg-paper-card rounded-3xl p-6 border border-paper-dark shadow-soft-natural space-y-2">
          <div className="flex items-center justify-between text-charcoal-muted">
            <span className="text-xs font-bold uppercase">Weather Logs</span>
            <AlertTriangle className="w-5 h-5 text-harvest" />
          </div>
          <p className="text-3xl font-black text-harvest">{totalAlerts}</p>
          <p className="text-[11px] font-bold text-charcoal-muted">District: {profile.district}</p>
        </div>

        {/* Metric 4 */}
        <div className="bg-paper-card rounded-3xl p-6 border border-paper-dark shadow-soft-natural space-y-2">
          <div className="flex items-center justify-between text-charcoal-muted">
            <span className="text-xs font-bold uppercase">{t('statKvkRequests')}</span>
            <ShieldCheck className="w-5 h-5 text-harvest-amber" />
          </div>
          <p className="text-3xl font-black text-forest">{escalatedIds.length}</p>
          <p className="text-[11px] font-bold text-leaf">Escalated this session</p>
        </div>

      </div>

      {/* Main Content Grid: Disease Outbreak Heatmap + Real-time Scan Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* District Outbreak Trends (Left 5 Cols) */}
        <div className="lg:col-span-5 bg-paper-card rounded-3xl p-6 border border-paper-dark shadow-soft-natural space-y-4">
          <h3 className="text-base font-extrabold text-forest uppercase tracking-wider">
            {t('diseaseTrendsTitle')}
          </h3>

          <div className="space-y-3">
            
            <div className="p-4 rounded-2xl bg-paper border border-paper-dark space-y-1">
              <div className="flex justify-between text-xs font-extrabold">
                <span className="text-forest">Khunti District</span>
                <span className="text-harvest">Early Blight (High Alert)</span>
              </div>
              <p className="text-xs text-charcoal-muted">412 scans in last 48 hours • 82% humidity trigger</p>
              <div className="w-full h-2 bg-paper-muted rounded-full overflow-hidden mt-1">
                <div className="h-full bg-harvest rounded-full" style={{ width: '80%' }} />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-paper border border-paper-dark space-y-1">
              <div className="flex justify-between text-xs font-extrabold">
                <span className="text-forest">Dumka District</span>
                <span className="text-harvest">Brown Planthopper</span>
              </div>
              <p className="text-xs text-charcoal-muted">189 scans in last 48 hours • Canal area focus</p>
              <div className="w-full h-2 bg-paper-muted rounded-full overflow-hidden mt-1">
                <div className="h-full bg-harvest-amber rounded-full" style={{ width: '55%' }} />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-paper border border-paper-dark space-y-1">
              <div className="flex justify-between text-xs font-extrabold">
                <span className="text-forest">Hazaribagh District</span>
                <span className="text-leaf">Paddy Stem Borer (Low)</span>
              </div>
              <p className="text-xs text-charcoal-muted">42 scans in last 48 hours • Contained</p>
              <div className="w-full h-2 bg-paper-muted rounded-full overflow-hidden mt-1">
                <div className="h-full bg-leaf rounded-full" style={{ width: '25%' }} />
              </div>
            </div>

          </div>
        </div>

        {/* Real-time Scan Feed (Right 7 Cols) */}
        <div className="lg:col-span-7 bg-paper-card rounded-3xl p-6 sm:p-8 border border-paper-dark shadow-soft-natural space-y-4">
          
          <div className="flex items-center justify-between border-b border-paper-muted pb-4">
            <div>
              <span className="text-xs font-extrabold uppercase text-harvest">Live Feed</span>
              <h3 className="text-xl font-black text-forest">{t('recentScansTitle')}</h3>
            </div>

            <span className="text-xs font-bold text-leaf bg-leaf-pale px-3 py-1 rounded-full">
              Live WebSockets Active
            </span>
          </div>

          <div className="space-y-4">
            {realScanLogs.length === 0 ? (
              <div className="p-6 rounded-2xl bg-paper border border-paper-dark text-center text-xs text-charcoal-muted font-semibold">
                No synced farm logs yet. Scan a crop or add a journal entry to see it here.
              </div>
            ) : (
              realScanLogs.map((item) => (
                <div
                  key={item.rawId}
                  className="p-4 rounded-2xl bg-paper border border-paper-dark space-y-3 hover:border-leaf transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-black text-forest truncate">{item.id}</span>
                      <span className="text-xs text-charcoal-muted shrink-0">• {item.timestamp}</span>
                    </div>

                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      item.status.includes('Escalated')
                        ? 'bg-harvest-pale text-forest border-harvest'
                        : item.status.includes('Synced')
                        ? 'bg-leaf-pale text-forest border-leaf/40'
                        : 'bg-paper-muted text-charcoal-muted border-paper-dark'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-black text-forest">
                      {item.farmerName} <span className="font-medium text-xs text-charcoal-muted">({item.district})</span>
                    </p>
                    <p className="text-xs text-charcoal font-semibold mt-0.5">
                      Crop: <span className="font-bold text-forest">{item.crop}</span> — {item.aiDetection}
                    </p>
                  </div>

                  {item.canEscalate && (
                    <div className="pt-2 border-t border-paper-dark/30 flex justify-end">
                      <button
                        onClick={() => handleEscalate(item.rawId)}
                        className="px-4 py-1.5 rounded-xl bg-forest hover:bg-forest-light text-paper text-xs font-bold shadow-xs transition-all"
                      >
                        {t('btnResolve')}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

        </div>

      </div>

    </section>
  );
};
