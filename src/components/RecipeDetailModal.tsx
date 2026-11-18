import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Edit3,
  Heart,
  Play,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ResilientImage } from './ResilientImage';

function formatScaledAmount(amount: number, multiplier: number): string {
  const scaled = amount * multiplier;
  if (Number.isInteger(scaled)) return String(scaled);
  return scaled.toFixed(1).replace(/\.0$/, '');
}

export const RecipeDetailModal: React.FC = () => {
  const {
    selectedRecipe,
    closeRecipeDetail,
    user,
    favorites,
    toggleFavorite,
    toggleOfflineSave,
    openEditForm,
    deleteRecipe,
  } = useApp();

  const [servingMultiplier, setServingMultiplier] = useState(1);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Simple kitchen step timer (minutes -> countdown seconds)
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    setServingMultiplier(1);
    setCheckedIngredients({});
    setCompletedSteps({});
    setConfirmDelete(false);
    setTimerRunning(false);
    setTimerSeconds(0);
  }, [selectedRecipe?.id]);

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) {
      if (timerSeconds <= 0) setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSeconds]);

  if (!selectedRecipe) return null;

  const isAuthor = Boolean(user && selectedRecipe.authorId === user.uid);
  const favEntry = favorites.find((f) => f.recipeId === selectedRecipe.id);
  const isFav = Boolean(favEntry);
  const isOfflineSaved = Boolean(favEntry?.savedOffline);
  const totalMinutes = selectedRecipe.prepMinutes + selectedRecipe.cookMinutes;

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-detail-title"
    >
      <div className="w-full max-w-4xl bg-white sm:rounded-3xl rounded-t-3xl border border-slate-200 overflow-hidden max-h-[94vh] flex flex-col">
        {/* Sticky Modal Top Action Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
            <span className="font-semibold text-emerald-800">{selectedRecipe.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">By {selectedRecipe.authorName}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void toggleFavorite(selectedRecipe)}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isFav
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-emerald-700 text-emerald-700' : ''}`} />
              <span className="hidden sm:inline">{isFav ? 'Favorited' : 'Favorite'}</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleOfflineSave(selectedRecipe)}
              aria-label="Toggle offline access"
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isOfflineSaved
                  ? 'bg-emerald-800 border-emerald-800 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span className="hidden sm:inline">{isOfflineSaved ? 'Saved Offline' : 'Save Offline'}</span>
            </button>

            {isAuthor && (
              <>
                <button
                  type="button"
                  onClick={() => openEditForm(selectedRecipe)}
                  aria-label="Edit recipe"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete((v) => !v)}
                  aria-label="Delete recipe"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={closeRecipeDetail}
              aria-label="Close recipe"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-8 space-y-8">
          {confirmDelete && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-red-900 font-medium">
                Delete "{selectedRecipe.title}" permanently?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void deleteRecipe(selectedRecipe.id)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800 cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          )}

          {/* Header & Hero Image */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-6 aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100">
              <ResilientImage
                src={selectedRecipe.imageUrl}
                alt={selectedRecipe.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                  <span>{selectedRecipe.cuisine}</span>
                  {selectedRecipe.dietaryTags.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{selectedRecipe.dietaryTags.join(' / ')}</span>
                    </>
                  )}
                </div>

                <h2
                  id="recipe-detail-title"
                  className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 leading-tight text-balance"
                >
                  {selectedRecipe.title}
                </h2>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  {selectedRecipe.description}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-3 pt-4 border-t border-slate-100 tabular-nums text-xs">
                <div>
                  <span className="text-slate-500 block">Prep</span>
                  <span className="text-sm font-semibold text-slate-900 mt-0.5 block">
                    {selectedRecipe.prepMinutes}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Cook</span>
                  <span className="text-sm font-semibold text-slate-900 mt-0.5 block">
                    {selectedRecipe.cookMinutes}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Total</span>
                  <span className="text-sm font-semibold text-slate-900 mt-0.5 block">
                    {totalMinutes}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Level</span>
                  <span className="text-sm font-semibold text-slate-900 mt-0.5 block">
                    {selectedRecipe.difficulty}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Kitchen Timer Strip */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-emerald-800" />
              <span className="text-sm font-medium text-slate-900">Kitchen Timer</span>
              <span className="font-mono text-base font-semibold tabular-nums text-emerald-800">
                {formatTimer(timerSeconds)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[5, 10, 15].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    setTimerSeconds(mins * 60);
                    setTimerRunning(true);
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-mono tabular-nums text-slate-700 hover:border-emerald-700 cursor-pointer"
                >
                  +{mins}m
                </button>
              ))}
              {timerSeconds > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    {timerRunning ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {timerRunning ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(0);
                    }}
                    aria-label="Reset timer"
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Ingredients & Method 2-Column Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Ingredients */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-editorial text-xl font-semibold text-slate-900">
                  Ingredients
                </h3>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {[0.5, 1, 2, 3].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setServingMultiplier(mult)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                        servingMultiplier === mult
                          ? 'bg-white text-slate-900 font-semibold shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mult}×
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-500 tabular-nums">
                Scaled for {Math.max(1, Math.round(selectedRecipe.servings * servingMultiplier))}{' '}
                servings. Tap an item to check it off.
              </p>

              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {selectedRecipe.ingredients.map((ing) => {
                  const checked = Boolean(checkedIngredients[ing.id]);
                  return (
                    <li key={ing.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngredients((prev) => ({ ...prev, [ing.id]: !prev[ing.id] }))
                        }
                        className="w-full min-h-[44px] py-2.5 flex items-start gap-3 text-left cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-emerald-800 border-emerald-800 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span
                          className={`text-sm leading-snug ${
                            checked ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          <span className="font-mono tabular-nums font-medium text-slate-900">
                            {formatScaledAmount(ing.amount, servingMultiplier)}{' '}
                            {ing.unit}
                          </span>{' '}
                          {ing.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Steps */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-editorial text-xl font-semibold text-slate-900">
                Preparation Steps
              </h3>

              <ol className="space-y-4">
                {selectedRecipe.steps.map((step, idx) => {
                  const done = Boolean(completedSteps[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer flex items-start gap-4 ${
                          done
                            ? 'bg-slate-50 border-slate-200 text-slate-400'
                            : 'bg-white border-slate-200 hover:border-emerald-700/50 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full text-xs font-mono tabular-nums font-semibold flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-emerald-800 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <span className={`text-sm sm:text-base leading-relaxed ${done ? 'line-through' : ''}`}>
                          {step}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
