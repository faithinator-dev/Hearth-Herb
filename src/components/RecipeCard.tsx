import React from 'react';
import { Bookmark, Clock, CloudOff, Heart } from 'lucide-react';
import { Recipe } from '../types/recipe';
import { useApp } from '../context/AppContext';
import { ResilientImage } from './ResilientImage';

interface RecipeCardProps {
  recipe: Recipe;
  compact?: boolean;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, compact = false }) => {
  const { favorites, toggleFavorite, openRecipeDetail } = useApp();
  const favEntry = favorites.find((f) => f.recipeId === recipe.id);
  const isFav = Boolean(favEntry);
  const isOfflineSaved = Boolean(favEntry?.savedOffline);
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;

  return (
    <article className="group bg-white border border-slate-200 rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 flex flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <button
          type="button"
          onClick={() => openRecipeDetail(recipe)}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-700"
          aria-label={`Open ${recipe.title}`}
        >
          <ResilientImage
            src={recipe.imageUrl}
            alt={recipe.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleFavorite(recipe);
          }}
          aria-label={isFav ? `Remove ${recipe.title} from favorites` : `Save ${recipe.title} to favorites`}
          className="absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/92 backdrop-blur-sm border border-slate-200/80 text-slate-700 hover:text-emerald-800 transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${isFav ? 'fill-emerald-700 text-emerald-700' : ''}`}
          />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
            <span className="truncate font-medium text-emerald-800">{recipe.category}</span>
            {recipe.syncStatus === 'pending' && (
              <span className="inline-flex items-center gap-1 text-amber-700 shrink-0">
                <CloudOff className="w-3.5 h-3.5" />
                Queued
              </span>
            )}
            {recipe.syncStatus !== 'pending' && isOfflineSaved && (
              <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
                <Bookmark className="w-3.5 h-3.5 text-emerald-700" />
                Offline
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => openRecipeDetail(recipe)}
            className="text-left w-full cursor-pointer"
          >
            <h3
              className={`font-editorial font-semibold text-slate-900 leading-snug group-hover:text-emerald-800 transition-colors ${
                compact ? 'text-base line-clamp-2' : 'text-lg line-clamp-2'
              }`}
            >
              {recipe.title}
            </h3>
          </button>

          {!compact && (
            <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
              {recipe.description}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {totalMinutes} min
          </span>
          <span aria-hidden="true">·</span>
          <span>{recipe.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.servings} servings</span>
        </div>
      </div>
    </article>
  );
};
