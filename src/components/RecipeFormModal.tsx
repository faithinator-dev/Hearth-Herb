import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CURATED_IMAGE_PRESETS } from '../data/seedRecipes';
import {
  DIETARY_OPTIONS,
  Ingredient,
  RECIPE_CATEGORIES,
  RecipeCategory,
  RecipeDifficulty,
} from '../types/recipe';
import { ResilientImage } from './ResilientImage';

export const RecipeFormModal: React.FC = () => {
  const { isFormOpen, closeForm, editingRecipe, saveRecipe } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(CURATED_IMAGE_PRESETS[0].url);
  const [category, setCategory] = useState<RecipeCategory>('Mains');
  const [cuisine, setCuisine] = useState('Modern Seasonal');
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>('Easy');
  const [prepMinutes, setPrepMinutes] = useState(15);
  const [cookMinutes, setCookMinutes] = useState(25);
  const [servings, setServings] = useState(4);
  const [isPublic, setIsPublic] = useState(true);
  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { id: 'ing-1', amount: 250, unit: 'g', name: '' },
  ]);
  const [steps, setSteps] = useState<string[]>(['']);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFormOpen) return;
    setFormError(null);
    if (editingRecipe) {
      setTitle(editingRecipe.title);
      setDescription(editingRecipe.description);
      setImageUrl(editingRecipe.imageUrl);
      setCategory(editingRecipe.category);
      setCuisine(editingRecipe.cuisine);
      setDifficulty(editingRecipe.difficulty);
      setPrepMinutes(editingRecipe.prepMinutes);
      setCookMinutes(editingRecipe.cookMinutes);
      setServings(editingRecipe.servings);
      setIsPublic(editingRecipe.isPublic);
      setDietaryTags(editingRecipe.dietaryTags);
      setIngredients(
        editingRecipe.ingredients.length > 0
          ? editingRecipe.ingredients
          : [{ id: 'ing-1', amount: 1, unit: 'cup', name: '' }]
      );
      setSteps(editingRecipe.steps.length > 0 ? editingRecipe.steps : ['']);
    } else {
      setTitle('');
      setDescription('');
      setImageUrl(CURATED_IMAGE_PRESETS[0].url);
      setCategory('Mains');
      setCuisine('Modern Seasonal');
      setDifficulty('Easy');
      setPrepMinutes(15);
      setCookMinutes(20);
      setServings(4);
      setIsPublic(true);
      setDietaryTags([]);
      setIngredients([{ id: 'ing-1', amount: 200, unit: 'g', name: '' }]);
      setSteps(['']);
    }
  }, [isFormOpen, editingRecipe]);

  if (!isFormOpen) return null;

  const toggleTag = (tag: string) => {
    setDietaryTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 8 ? [...prev, tag] : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanIngredients = ingredients.filter((i) => i.name.trim().length > 0);
    const cleanSteps = steps.map((s) => s.trim()).filter((s) => s.length > 0);

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      setFormError('Recipe title must be between 2 and 120 characters.');
      return;
    }
    if (cleanDesc.length < 5 || cleanDesc.length > 600) {
      setFormError('Description must be between 5 and 600 characters.');
      return;
    }
    if (cleanIngredients.length === 0) {
      setFormError('Add at least one ingredient.');
      return;
    }
    if (cleanSteps.length === 0) {
      setFormError('Add at least one preparation step.');
      return;
    }

    await saveRecipe({
      id: editingRecipe?.id,
      title: cleanTitle,
      description: cleanDesc,
      imageUrl: imageUrl.trim().slice(0, 800),
      category,
      cuisine: cuisine.trim() || 'Contemporary',
      difficulty,
      prepMinutes,
      cookMinutes,
      servings,
      dietaryTags,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      isPublic,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-form-title"
    >
      <div className="w-full max-w-3xl bg-white sm:rounded-3xl rounded-t-3xl border border-slate-200 overflow-hidden max-h-[94vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="recipe-form-title" className="font-editorial text-xl font-semibold text-slate-900">
            {editingRecipe ? 'Edit Recipe' : 'Create New Recipe'}
          </h2>
          <button
            type="button"
            onClick={closeForm}
            aria-label="Close recipe editor"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto p-6 space-y-6">
          {formError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-8 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Recipe Title</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Roasted Meyer Lemon Chicken with Thyme"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Short Description
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe flavors, texture, and serving notes..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="md:col-span-4 space-y-2">
              <label className="block text-xs font-medium text-slate-600">Photo Preview</label>
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage src={imageUrl} alt={title || 'Recipe preview'} className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          {/* URL-Based Image Reference */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600">
              Image URL Reference (stored as URL — zero binary upload overhead)
            </label>
            <input
              type="text"
              maxLength={800}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/dish.jpg or choose a studio preset below"
              className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-emerald-700"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {CURATED_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                    imageUrl === preset.url
                      ? 'bg-emerald-800 border-emerald-800 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Metadata Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                {RECIPE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as RecipeDifficulty)}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Challenging">Challenging</option>
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Cuisine</label>
              <input
                type="text"
                maxLength={60}
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Prep (min)</label>
              <input
                type="number"
                min={0}
                max={600}
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cook (min)</label>
              <input
                type="number"
                min={0}
                max={1440}
                value={cookMinutes}
                onChange={(e) => setCookMinutes(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Servings</label>
              <input
                type="number"
                min={1}
                max={50}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-mono tabular-nums text-slate-900"
              />
            </div>
          </div>

          {/* Dietary Tags */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">Dietary Attributes</label>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((tag) => {
                const active = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-800 border-emerald-800 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ingredients */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">Ingredients</label>
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => [
                    ...prev,
                    { id: `ing-${Date.now()}`, amount: 1, unit: 'tbsp', name: '' },
                  ])
                }
                className="text-xs font-medium text-emerald-800 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Ingredient
              </button>
            </div>
            <div className="space-y-2">
              {ingredients.map((ing, idx) => (
                <div key={ing.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="number"
                    step="0.25"
                    min={0}
                    aria-label="Amount"
                    value={ing.amount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setIngredients((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, amount: val } : item))
                      );
                    }}
                    className="col-span-3 sm:col-span-2 min-h-[40px] px-2.5 py-1.5 border border-slate-200 rounded-xl text-sm font-mono tabular-nums"
                  />
                  <input
                    type="text"
                    aria-label="Unit"
                    placeholder="unit"
                    value={ing.unit}
                    onChange={(e) => {
                      const val = e.target.value;
                      setIngredients((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, unit: val } : item))
                      );
                    }}
                    className="col-span-3 sm:col-span-2 min-h-[40px] px-2.5 py-1.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    type="text"
                    aria-label="Ingredient name"
                    placeholder="Ingredient name"
                    value={ing.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setIngredients((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                      );
                    }}
                    className="col-span-5 sm:col-span-7 min-h-[40px] px-3 py-1.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <button
                    type="button"
                    disabled={ingredients.length <= 1}
                    onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove ingredient"
                    className="col-span-1 min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">Preparation Steps</label>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="text-xs font-medium text-emerald-800 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Step
              </button>
            </div>
            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="mt-2.5 w-6 h-6 rounded-full bg-slate-100 text-xs font-mono tabular-nums text-slate-600 flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    maxLength={600}
                    placeholder={`Step ${idx + 1} instructions...`}
                    value={step}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSteps((prev) => prev.map((s, i) => (i === idx ? val : s)));
                    }}
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                  <button
                    type="button"
                    disabled={steps.length <= 1}
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove step"
                    className="mt-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Visibility & Submit */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-4 h-4 accent-emerald-800 rounded"
              />
              Publish publicly to community discovery
            </label>

            <div className="flex items-center gap-3 justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
              >
                {editingRecipe ? 'Save Changes' : 'Publish Recipe'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
