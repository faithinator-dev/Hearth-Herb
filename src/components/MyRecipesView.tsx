import React from 'react';
import { BookMarked, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RecipeCard } from './RecipeCard';

export const MyRecipesView: React.FC = () => {
  const { user, recipes, openCreateForm, openAuthModal } = useApp();

  if (!user) {
    return (
      <div className="py-12">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto">
            <BookMarked className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-slate-900">
            Your Personal Recipe Book
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with Google to write, edit, and sync your own kitchen creations across every device—even when offline.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Sign In to Create Recipes
          </button>
        </div>
      </div>
    );
  }

  const myRecipes = recipes.filter((r) => r.authorId === user.uid);

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-slate-900">My Recipes</h1>
          <p className="text-sm text-slate-600 mt-1">
            Dishes authored by you, synced to your Firebase library.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Recipe
        </button>
      </div>

      {myRecipes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center max-w-lg mx-auto space-y-4">
          <p className="font-editorial text-xl font-semibold text-slate-900">
            You haven't added a recipe yet
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Record a family favorite or a weeknight experiment. Your recipes work offline and sync automatically.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Your First Recipe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {myRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
