export type RecipeCategory =
  | 'Breakfast'
  | 'Mains'
  | 'Pasta & Grains'
  | 'Salads'
  | 'Desserts'
  | 'Quick 20-Min'
  | 'Plant-Based'
  | 'Baking';

export type RecipeDifficulty = 'Easy' | 'Medium' | 'Challenging';

export type MeasurementUnit = 'metric' | 'imperial';

export interface Ingredient {
  id: string;
  amount: number;
  unit: string;
  name: string;
}

export interface Recipe {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  description: string;
  imageUrl: string;
  category: RecipeCategory;
  cuisine: string;
  difficulty: RecipeDifficulty;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  dietaryTags: string[];
  ingredients: Ingredient[];
  steps: string[];
  isPublic: boolean;
  version: number;
  clientUpdatedAt: number;
  createdAtMs: number;
  updatedAtMs: number;
  isSeeded?: boolean;
  syncStatus?: 'synced' | 'pending';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  bio: string;
  dietaryPreferences: string[];
  offlineAutoCache: boolean;
  measurementUnit: MeasurementUnit;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FavoriteEntry {
  recipeId: string;
  userId: string;
  savedOffline: boolean;
  titleSnapshot: string;
  imageUrlSnapshot: string;
  categorySnapshot: string;
  totalMinutesSnapshot: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RecentViewEntry {
  recipeId: string;
  userId: string;
  viewedAtMs: number;
}

export type SyncOperationType =
  | 'UPSERT_RECIPE'
  | 'DELETE_RECIPE'
  | 'SET_FAVORITE'
  | 'REMOVE_FAVORITE'
  | 'UPDATE_PROFILE'
  | 'RECORD_VIEW';

export interface QueuedSyncOperation {
  opKey: string;
  type: SyncOperationType;
  targetId: string;
  payload: unknown;
  queuedAt: number;
  attempts: number;
}

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Breakfast',
  'Mains',
  'Pasta & Grains',
  'Salads',
  'Desserts',
  'Quick 20-Min',
  'Plant-Based',
  'Baking',
];

export const DIETARY_OPTIONS: string[] = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'High-Protein',
  'Low-Carb',
  'Nut-Free',
];
