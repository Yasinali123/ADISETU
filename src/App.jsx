import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { FarmProvider } from './context/FarmContext';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { Footer } from './components/layout/Footer';

// Eager Home screen for fast initial load
import { HeroSection } from './components/farmer/HeroSection';
import { DashboardOverview } from './components/farmer/DashboardOverview';

// Lazy-loaded feature screens (code-splitting for faster rural mobile loads)
const CropScanner = lazy(() =>
  import('./components/farmer/CropScanner').then((m) => ({ default: m.CropScanner }))
);
const CropRecommendation = lazy(() =>
  import('./components/farmer/CropRecommendation').then((m) => ({ default: m.CropRecommendation }))
);
const WeatherIntelligence = lazy(() =>
  import('./components/farmer/WeatherIntelligence').then((m) => ({ default: m.WeatherIntelligence }))
);
const SoilAdvisory = lazy(() =>
  import('./components/farmer/SoilAdvisory').then((m) => ({ default: m.SoilAdvisory }))
);
const VoiceInterface = lazy(() =>
  import('./components/farmer/VoiceInterface').then((m) => ({ default: m.VoiceInterface }))
);
const LocalKnowledge = lazy(() =>
  import('./components/farmer/LocalKnowledge').then((m) => ({ default: m.LocalKnowledge }))
);
const JharkhandMap = lazy(() =>
  import('./components/farmer/JharkhandMap').then((m) => ({ default: m.JharkhandMap }))
);
const FarmHistory = lazy(() =>
  import('./components/farmer/FarmHistory').then((m) => ({ default: m.FarmHistory }))
);
const MarketAndSchemes = lazy(() =>
  import('./components/farmer/MarketAndSchemes').then((m) => ({ default: m.MarketAndSchemes }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const VoiceAgentWidget = lazy(() =>
  import('./components/layout/VoiceAgentWidget').then((m) => ({ default: m.VoiceAgentWidget }))
);

const ScreenLoader = () => (
  <div className="py-20 flex flex-col items-center justify-center gap-3 text-charcoal-muted animate-fadeIn">
    <Loader2 className="w-7 h-7 text-harvest animate-spin" />
    <p className="text-xs font-bold">Loading screen...</p>
  </div>
);

function MainContent() {
  const { t } = useLanguage();
  const [activeTab, setActiveTabState] = useState('home');
  const [voiceAutoStartToken, setVoiceAutoStartToken] = useState(0);
  const [isAdminMode, setIsAdminMode] = useState(false);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    if (tab === 'voice') {
      setVoiceAutoStartToken((n) => n + 1);
    }
  };

  // Scroll back to top smoothly whenever switching screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, isAdminMode]);

  const handleStartFarm = () => setActiveTab('voice');
  const handleScanClick = () => setActiveTab('scan');

  const isSubPage = !isAdminMode && activeTab !== 'home';

  return (
    <div className="min-h-screen flex flex-col bg-paper text-charcoal font-sans selection:bg-harvest-amber selection:text-forest-dark overflow-x-clip w-full max-w-full">

      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdminMode={isAdminMode}
        setIsAdminMode={setIsAdminMode}
      />

      {/* Main Content Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-24 lg:pb-14">

        {/* Simple Back-to-Home bar on feature screens */}
        {isSubPage && (
          <div className="pt-2.5 sm:pt-5 pb-0.5 animate-fadeIn">
            <button
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-paper-card border border-paper-dark hover:border-forest text-xs font-bold text-forest shadow-xs transition-all hover:bg-paper-muted"
            >
              <ArrowLeft className="w-4 h-4 text-harvest" />
              <span>{t('btnBackHome')}</span>
            </button>
          </div>
        )}

        <Suspense fallback={<ScreenLoader />}>
          {/* EXPERT ADMIN MODE OVERRIDE */}
          {isAdminMode ? (
            <AdminDashboard />
          ) : (
            <div key={activeTab} className="animate-fadeIn">
              {/* HOME TAB: Clean, Focused, Easy-to-Use Action Hub */}
              {activeTab === 'home' && (
                <div className="space-y-6 sm:space-y-10">
                  <HeroSection
                    onStartFarm={handleStartFarm}
                    onScanClick={handleScanClick}
                  />
                  <DashboardOverview
                    onMicClick={() => setActiveTab('voice')}
                    onScanClick={handleScanClick}
                    onTabChange={setActiveTab}
                  />
                </div>
              )}

              {/* DEDICATED INDIVIDUAL FEATURE SCREENS */}
              {activeTab === 'scan' && <CropScanner onVoiceClick={() => setActiveTab('voice')} />}
              {activeTab === 'recommend' && <CropRecommendation />}
              {activeTab === 'weather' && <WeatherIntelligence />}
              {activeTab === 'soil' && <SoilAdvisory />}
              {activeTab === 'voice' && <VoiceInterface autoStartToken={voiceAutoStartToken} />}
              {activeTab === 'knowledge' && <LocalKnowledge />}
              {activeTab === 'map' && <JharkhandMap />}
              {activeTab === 'history' && <FarmHistory />}
              {activeTab === 'market' && <MarketAndSchemes />}
              {activeTab === 'admin' && <AdminDashboard />}
            </div>
          )}
        </Suspense>

      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Desktop Floating Voice Agent Widget */}
      {!isAdminMode && activeTab !== 'voice' && (
        <div className="hidden lg:block">
          <Suspense fallback={null}>
            <VoiceAgentWidget onOpenVoiceTab={() => setActiveTab('voice')} />
          </Suspense>
        </div>
      )}

      {/* Footer */}
      <Footer />

    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <FarmProvider>
        <MainContent />
      </FarmProvider>
    </LanguageProvider>
  );
}
