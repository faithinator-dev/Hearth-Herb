import React from 'react';
import { Plus } from 'lucide-react';
import { AppTab, useApp } from '../context/AppContext';

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Discover' },
  { id: 'search', label: 'Search' },
  { id: 'my-recipes', label: 'My Recipes' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'profile', label: 'Account' },
];

export const HeaderNav: React.FC = () => {
  const { activeTab, setActiveTab, openCreateForm, user, openAuthModal } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Hearth &amp; Herb
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-800 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs sm:text-sm font-medium hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Recipe
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs sm:text-sm font-medium hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
