import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { FarmProvider } from './context/FarmContext';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { Footer } from './components/layout/Footer';
import { VoiceAgentWidget } from './components/layout/VoiceAgentWidget';

// Farmer Views
import { HeroSection } from './components/farmer/HeroSection';
import { DashboardOverview } from './components/farmer/DashboardOverview';
import { CropScanner } from './components/farmer/CropScanner';
import { CropRecommendation } from './components/farmer/CropRecommendation';
import { WeatherIntelligence } from './components/farmer/WeatherIntelligence';
import { SoilAdvisory } from './components/farmer/SoilAdvisory';
import { VoiceInterface } from './components/farmer/VoiceInterface';
import { LocalKnowledge } from './components/farmer/LocalKnowledge';
import { JharkhandMap } from './components/farmer/JharkhandMap';
import { FarmHistory } from './components/farmer/FarmHistory';
import { MarketAndSchemes } from './components/farmer/MarketAndSchemes';

// Admin View
import { AdminDashboard } from './components/admin/AdminDashboard';

function MainContent() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('home');
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Scroll back to top smoothly whenever switching screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, isAdminMode]);

  const handleStartFarm = () => setActiveTab('voice');
  const handleScanClick = () => setActiveTab('scan');

  const isSubPage = !isAdminMode && activeTab !== 'home';

  return (
    <div className="min-h-screen flex flex-col bg-paper text-charcoal font-sans selection:bg-harvest-amber selection:text-forest-dark">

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
          <div className="pt-5 pb-1 animate-fadeIn">
            <button
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-paper-card border border-paper-dark hover:border-forest text-xs font-bold text-forest shadow-xs transition-all hover:bg-paper-muted"
            >
              <ArrowLeft className="w-4 h-4 text-harvest" />
              <span>{t('btnBackHome')}</span>
            </button>
          </div>
        )}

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
            {activeTab === 'voice' && <VoiceInterface />}
            {activeTab === 'knowledge' && <LocalKnowledge />}
            {activeTab === 'map' && <JharkhandMap />}
            {activeTab === 'history' && <FarmHistory />}
            {activeTab === 'market' && <MarketAndSchemes />}
            {activeTab === 'admin' && <AdminDashboard />}
          </div>
        )}

      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Desktop Floating Voice Agent Widget (hidden on voice tab & mobile to avoid duplicate mic buttons) */}
      {!isAdminMode && activeTab !== 'voice' && (
        <div className="hidden lg:block">
          <VoiceAgentWidget onOpenVoiceTab={() => setActiveTab('voice')} />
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
