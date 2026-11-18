import React, { useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FavoritesView } from './components/FavoritesView';
import { FlutterGuideModal } from './components/FlutterGuideModal';
import { HeaderNav } from './components/HeaderNav';
import { HomeView } from './components/HomeView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MyRecipesView } from './components/MyRecipesView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProfileView } from './components/ProfileView';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { RecipeFormModal } from './components/RecipeFormModal';
import { SearchView } from './components/SearchView';
import { RecipeCategory } from './types/recipe';

const AppShell: React.FC = () => {
  const {
    showOnboarding,
    completeOnboarding,
    activeTab,
    setActiveTab,
    isOnline,
    syncQueue,
    isSyncing,
    flushSyncQueue,
    toast,
    dismissToast,
  } = useApp();

  const [searchCategory, setSearchCategory] = useState<RecipeCategory | 'All'>('All');
  const [showFlutterModal, setShowFlutterModal] = useState(false);

  const handleCategoryFromHome = (category: RecipeCategory) => {
    setSearchCategory(category);
    setActiveTab('search');
  };

  if (showOnboarding) {
    return <OnboardingFlow onComplete={completeOnboarding} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderNav />

      {/* Real Connectivity / Sync Banner (only visible when offline or syncing queued writes) */}
      {(!isOnline || syncQueue.length > 0) && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {!isOnline ? (
                <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
              ) : (
                <RefreshCw className={`w-4 h-4 text-amber-700 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              )}
              <span>
                {!isOnline
                  ? `Offline mode active — viewing cached recipes${
                      syncQueue.length > 0 ? ` (${syncQueue.length} queued for sync)` : ''
                    }.`
                  : `Synchronizing ${syncQueue.length} queued offline change(s) with Firebase...`}
              </span>
            </div>
            {isOnline && syncQueue.length > 0 && (
              <button
                type="button"
                onClick={() => void flushSyncQueue()}
                className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Sync
              </button>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-12">
        {activeTab === 'home' && <HomeView onSelectCategory={handleCategoryFromHome} />}
        {activeTab === 'search' && (
          <SearchView
            initialCategory={searchCategory}
            onCategoryReset={() => setSearchCategory('All')}
          />
        )}
        {activeTab === 'my-recipes' && <MyRecipesView />}
        {activeTab === 'favorites' && <FavoritesView />}
        {activeTab === 'profile' && (
          <ProfileView onOpenFlutterModal={() => setShowFlutterModal(true)} />
        )}
      </main>

      <MobileBottomNav />
      <RecipeDetailModal />
      <RecipeFormModal />
      <AuthModal />
      <FlutterGuideModal open={showFlutterModal} onClose={() => setShowFlutterModal(false)} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-3 text-sm"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
