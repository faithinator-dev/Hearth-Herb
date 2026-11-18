import React, { useMemo, useState } from 'react';
import { Bookmark, Download, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RecipeCard } from './RecipeCard';

export const FavoritesView: React.FC = () => {
  const { user, recipes, favorites, openAuthModal, setActiveTab, cacheAllFavoritesOffline } =
    useApp();
  const [filterMode, setFilterMode] = useState<'all' | 'offline'>('all');

  const favRecipes = useMemo(() => {
    const favMap = new Map(favorites.map((f) => [f.recipeId, f]));
    return recipes
      .filter((r) => {
        const entry = favMap.get(r.id);
        if (!entry) return false;
        if (filterMode === 'offline') return entry.savedOffline;
        return true;
      });
  }, [recipes, favorites, filterMode]);

  if (!user) {
    return (
      <div className="py-12">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
            <Heart className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            Saved &amp; Offline Favorites
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in to bookmark dishes, cache recipe photography locally, and cook offline anywhere.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Sign In to View Favorites
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-slate-900">Favorites</h1>
          <p className="text-sm text-slate-600 mt-1">
            Your saved dishes and offline-pinned kitchen staples.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterMode === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              All ({favorites.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('offline')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                filterMode === 'offline' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Offline Ready ({favorites.filter((f) => f.savedOffline).length})
            </button>
          </div>

          {favorites.length > 0 && (
            <button
              type="button"
              onClick={() => void cacheAllFavoritesOffline()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Cache Images Offline
            </button>
          )}
        </div>
      </div>

      {favRecipes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center max-w-lg mx-auto space-y-4">
          <p className="font-editorial text-xl font-semibold text-slate-900">
            {filterMode === 'offline' ? 'No recipes pinned offline yet' : 'No favorite recipes yet'}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tap the heart icon on any recipe card to save it here for quick weeknight access.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Discover Recipes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {favRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
