import React from 'react';
import {
  ArrowRight,
  Clock,
  Coffee,
  Cookie,
  Flame,
  Leaf,
  Salad,
  Sparkles,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RECIPE_CATEGORIES, RecipeCategory } from '../types/recipe';
import { RecipeCard } from './RecipeCard';
import { ResilientImage } from './ResilientImage';

interface HomeViewProps {
  onSelectCategory: (category: RecipeCategory) => void;
}

const CATEGORY_META: Record<
  RecipeCategory,
  { subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Breakfast: { subtitle: 'Morning skillets & bakes', icon: Coffee },
  Mains: { subtitle: 'Weeknight centerpieces', icon: UtensilsCrossed },
  'Pasta & Grains': { subtitle: 'Handmade & comforting', icon: Wheat },
  Salads: { subtitle: 'Crisp seasonal bowls', icon: Salad },
  Desserts: { subtitle: 'Cakes & sweet finishes', icon: Sparkles },
  'Quick 20-Min': { subtitle: 'Fast skillet dinners', icon: Flame },
  'Plant-Based': { subtitle: 'Vibrant vegetable dishes', icon: Leaf },
  Baking: { subtitle: 'Loaves & pastry craft', icon: Cookie },
};

export const HomeView: React.FC<HomeViewProps> = ({ onSelectCategory }) => {
  const { recipes, recentRecipeIds, isLoadingRecipes, recipesError, openRecipeDetail, setActiveTab } =
    useApp();

  const featured = recipes[0];
  const recentRecipes = recentRecipeIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .slice(0, 4);

  const newlyAdded = recipes.slice(0, 8);

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      {featured && (
        <section className="bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[440px] bg-slate-100">
            <ResilientImage
              src={featured.imageUrl}
              alt={featured.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent lg:hidden" />
            <div className="absolute bottom-4 left-4 right-4 text-white lg:hidden">
              <p className="text-xs font-medium text-emerald-200 mb-1">Featured Recipe</p>
              <h1 className="font-editorial text-2xl font-semibold leading-tight text-balance">
                {featured.title}
              </h1>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-emerald-800">Featured Today</span>
                <span aria-hidden="true">·</span>
                <span>{featured.cuisine}</span>
                <span aria-hidden="true">·</span>
                <span>{featured.category}</span>
              </div>

              <h1 className="hidden lg:block font-editorial text-3xl xl:text-4xl font-semibold text-slate-900 leading-[1.15] text-balance">
                {featured.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {featured.description}
              </p>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-100 tabular-nums">
                <div>
                  <p className="text-xs text-slate-500">Total Time</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">
                    {featured.prepMinutes + featured.cookMinutes} min
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Yield</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">
                    {featured.servings} servings
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Difficulty</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">{featured.difficulty}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openRecipeDetail(featured)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
                >
                  Start Cooking
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('search')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Browse All Recipes
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recipe Category Cards */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="categories-heading" className="font-editorial text-2xl font-semibold text-slate-900">
            Explore by Category
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className="text-sm font-medium text-emerald-800 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {RECIPE_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category];
            const Icon = meta.icon;
            const count = recipes.filter((r) => r.category === category).length;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className="min-h-[88px] text-left p-4 bg-white border border-slate-200 rounded-2xl hover:border-emerald-700/60 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-emerald-800 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400">{count}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{category}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{meta.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Viewed Recipes */}
      {recentRecipes.length > 0 && (
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recent-heading" className="font-editorial text-2xl font-semibold text-slate-900">
              Recently Viewed
            </h2>
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Quick resume
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} compact />
            ))}
          </div>
        </section>
      )}

      {/* Newly Added Recipes */}
      <section aria-labelledby="new-recipes-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="new-recipes-heading" className="font-editorial text-2xl font-semibold text-slate-900">
            Newly Added &amp; Seasonal
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">{recipes.length} recipes available</span>
        </div>

        {recipesError && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
            {recipesError}
          </div>
        )}

        {isLoadingRecipes && recipes.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-1/3 bg-slate-200 rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {newlyAdded.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
