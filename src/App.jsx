import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { FarmProvider } from './context/FarmContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';
import { HomeDashboard } from './components/farmer/HomeDashboard';

// Lazy-loaded feature screens (all existing functionality preserved verbatim)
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
    <Loader2 className="w-7 h-7 text-harvest-amber animate-spin" />
    <p className="text-xs font-bold">Loading...</p>
  </div>
);

function MainContent() {
  const { t } = useLanguage();
  const [activeTab, setActiveTabState] = useState('home');
  const [voiceAutoStartToken, setVoiceAutoStartToken] = useState(0);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    if (tab === 'voice') {
      setVoiceAutoStartToken((n) => n + 1);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, isAdminMode]);

  const isSubPage = !isAdminMode && activeTab !== 'home';

  return (
    <div className="min-h-screen flex bg-paper text-charcoal font-sans selection:bg-harvest-amber selection:text-forest-dark overflow-x-clip w-full max-w-full">
      {/* Left Forest Green Sidebar (Desktop sticky + Mobile drawer) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdminMode={isAdminMode}
        setIsAdminMode={setIsAdminMode}
        onOpenAuth={() => setAuthModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {/* Right Content Shell (offset by fixed sidebar width on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen lg:pl-[232px]">
        {/* Top Navigation Bar */}
        <Header
          setActiveTab={setActiveTab}
          setIsAdminMode={setIsAdminMode}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-10">
          {isSubPage && (
            <div className="pb-3 animate-fadeIn">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-paper-card border border-paper-dark hover:border-forest text-xs font-bold text-forest transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-harvest" />
                <span>{t('btnBackHome')}</span>
              </button>
            </div>
          )}

          <Suspense fallback={<ScreenLoader />}>
            {isAdminMode ? (
              <AdminDashboard />
            ) : (
              <div key={activeTab} className="animate-fadeIn">
                {activeTab === 'home' && (
                  <HomeDashboard
                    onMicClick={() => setActiveTab('voice')}
                    onScanClick={() => setActiveTab('scan')}
                    onTabChange={setActiveTab}
                  />
                )}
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

        {/* Footer — hidden on Home dashboard for a clean full-screen dashboard look matching reference */}
        {activeTab !== 'home' && <Footer />}
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Desktop Floating Voice Widget */}
      {!isAdminMode && activeTab !== 'voice' && activeTab !== 'home' && (
        <div className="hidden lg:block">
          <Suspense fallback={null}>
            <VoiceAgentWidget onOpenVoiceTab={() => setActiveTab('voice')} />
          </Suspense>
        </div>
      )}

      {/* Account / Cloud Sync Modal */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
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
