import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DIETARY_OPTIONS, RECIPE_CATEGORIES, RecipeCategory, RecipeDifficulty } from '../types/recipe';
import { RecipeCard } from './RecipeCard';

interface SearchViewProps {
  initialCategory: RecipeCategory | 'All';
  onCategoryReset: () => void;
}

export const SearchView: React.FC<SearchViewProps> = ({ initialCategory, onCategoryReset }) => {
  const { recipes } = useApp();
  const [queryText, setQueryText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory | 'All'>(initialCategory);
  const [selectedDifficulty, setSelectedDifficulty] = useState<RecipeDifficulty | 'All'>('All');
  const [maxMinutes, setMaxMinutes] = useState<number | 'All'>('All');
  const [selectedDietary, setSelectedDietary] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'quickest' | 'alpha'>('newest');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Sync if navigated from Home category card
  React.useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const result = recipes.filter((r) => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && r.difficulty !== selectedDifficulty) return false;
      const total = r.prepMinutes + r.cookMinutes;
      if (maxMinutes !== 'All' && total > maxMinutes) return false;
      if (selectedDietary !== 'All' && !r.dietaryTags.includes(selectedDietary)) return false;

      if (!q) return true;
      const inTitle = r.title.toLowerCase().includes(q);
      const inDesc = r.description.toLowerCase().includes(q);
      const inCuisine = r.cuisine.toLowerCase().includes(q);
      const inIng = r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      const inAuthor = r.authorName.toLowerCase().includes(q);
      return inTitle || inDesc || inCuisine || inIng || inAuthor;
    });

    if (sortBy === 'quickest') {
      return [...result].sort(
        (a, b) => a.prepMinutes + a.cookMinutes - (b.prepMinutes + b.cookMinutes)
      );
    }
    if (sortBy === 'alpha') {
      return [...result].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...result].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [recipes, queryText, selectedCategory, selectedDifficulty, maxMinutes, selectedDietary, sortBy]);

  const clearFilters = () => {
    setQueryText('');
    setSelectedCategory('All');
    setSelectedDifficulty('All');
    setMaxMinutes('All');
    setSelectedDietary('All');
    setSortBy('newest');
    onCategoryReset();
  };

  const hasActiveFilters =
    Boolean(queryText) ||
    selectedCategory !== 'All' ||
    selectedDifficulty !== 'All' ||
    maxMinutes !== 'All' ||
    selectedDietary !== 'All';

  return (
    <div className="space-y-6 pb-12">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-semibold text-slate-900">
              Search &amp; Discover
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Filter by ingredient, cooking time, difficulty, or dietary preference.
            </p>
          </div>
          <p className="text-xs font-mono tabular-nums text-slate-500">
            {filtered.length} {filtered.length === 1 ? 'recipe' : 'recipes'} matched
          </p>
        </div>

        {/* Search & Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search recipes, ingredients (e.g. salmon, fennel, sage)..."
              aria-label="Search recipes and ingredients"
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAdvanced
                  ? 'bg-emerald-800 border-emerald-800 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>

            <select
              aria-label="Sort recipes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'quickest' | 'alpha')}
              className="min-h-[44px] px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="quickest">Quickest</option>
              <option value="alpha">A to Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              onCategoryReset();
            }}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            All Categories
          </button>
          {RECIPE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Expandable Filter Panel */}
        {showAdvanced && (
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Difficulty</label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as RecipeDifficulty | 'All')}
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                <option value="All">Any Difficulty</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Challenging">Challenging</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Max Total Time</label>
              <select
                value={String(maxMinutes)}
                onChange={(e) =>
                  setMaxMinutes(e.target.value === 'All' ? 'All' : Number(e.target.value))
                }
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                <option value="All">Any Duration</option>
                <option value="20">20 minutes or less</option>
                <option value="35">35 minutes or less</option>
                <option value="60">60 minutes or less</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Dietary Tag</label>
              <select
                value={selectedDietary}
                onChange={(e) => setSelectedDietary(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                <option value="All">All Diets</option>
                {DIETARY_OPTIONS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-lg mx-auto">
          <p className="font-editorial text-xl font-semibold text-slate-900 mb-2">
            No matching recipes found
          </p>
          <p className="text-sm text-slate-600 mb-5">
            Try clearing a dietary filter or searching for a broader ingredient name.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
