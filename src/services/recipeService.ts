import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FavoriteEntry,
  QueuedSyncOperation,
  RecentViewEntry,
  Recipe,
  RecipeCategory,
  RecipeDifficulty,
  UserProfile,
} from '../types/recipe';

const VALID_CATEGORIES: RecipeCategory[] = [
  'Breakfast',
  'Mains',
  'Pasta & Grains',
  'Salads',
  'Desserts',
  'Quick 20-Min',
  'Plant-Based',
  'Baking',
];

const VALID_DIFFICULTIES: RecipeDifficulty[] = ['Easy', 'Medium', 'Challenging'];

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

function sanitizeRecipePayload(recipe: Recipe, authorId: string) {
  const category = VALID_CATEGORIES.includes(recipe.category) ? recipe.category : 'Mains';
  const difficulty = VALID_DIFFICULTIES.includes(recipe.difficulty) ? recipe.difficulty : 'Easy';

  return {
    id: sanitizeId(recipe.id),
    authorId,
    authorName: (recipe.authorName || 'Home Cook').trim().slice(0, 80),
    title: recipe.title.trim().slice(0, 120),
    description: recipe.description.trim().slice(0, 600),
    imageUrl: (recipe.imageUrl || '').trim().slice(0, 800),
    category,
    cuisine: (recipe.cuisine || 'Contemporary').trim().slice(0, 60),
    difficulty,
    prepMinutes: Math.max(0, Math.min(600, Math.round(recipe.prepMinutes))),
    cookMinutes: Math.max(0, Math.min(1440, Math.round(recipe.cookMinutes))),
    servings: Math.max(1, Math.min(50, Math.round(recipe.servings))),
    dietaryTags: recipe.dietaryTags.slice(0, 8).map((t) => t.trim().slice(0, 40)).filter(Boolean),
    ingredients: recipe.ingredients.slice(0, 50).map((ing, idx) => ({
      id: sanitizeId(ing.id || `ing_${idx}`),
      amount: Number.isFinite(ing.amount) ? Math.max(0, ing.amount) : 1,
      unit: (ing.unit || '').trim().slice(0, 24),
      name: (ing.name || 'Ingredient').trim().slice(0, 120),
    })),
    steps: recipe.steps.slice(0, 40).map((s) => s.trim().slice(0, 600)).filter(Boolean),
    isPublic: Boolean(recipe.isPublic),
    version: Math.max(1, Math.min(1000000, Math.round(recipe.version || 1))),
    clientUpdatedAt: Math.max(0, Math.round(recipe.clientUpdatedAt || Date.now())),
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName || user.displayName || 'Home Cook',
        email: data.email || user.email || '',
        photoUrl: data.photoUrl || user.photoURL || '',
        bio: data.bio || '',
        dietaryPreferences: Array.isArray(data.dietaryPreferences) ? data.dietaryPreferences : [],
        offlineAutoCache: Boolean(data.offlineAutoCache ?? true),
        measurementUnit: data.measurementUnit === 'imperial' ? 'imperial' : 'metric',
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    }

    const newProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'Home Cook').slice(0, 80),
      email: (user.email || 'user@hearthherb.app').slice(0, 160),
      photoUrl: (user.photoURL || '').slice(0, 500),
      bio: 'Seasonal home cook collecting favorite dishes.',
      dietaryPreferences: [] as string[],
      offlineAutoCache: true,
      measurementUnit: 'metric' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);
    const now = Date.now();
    return {
      ...newProfile,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileRemote(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  const userRef = doc(db, 'users', profile.uid);
  try {
    await updateDoc(userRef, {
      displayName: (profile.displayName || 'Home Cook').trim().slice(0, 80),
      photoUrl: (profile.photoUrl || '').trim().slice(0, 500),
      bio: (profile.bio || '').trim().slice(0, 280),
      dietaryPreferences: profile.dietaryPreferences
        .slice(0, 8)
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean),
      offlineAutoCache: Boolean(profile.offlineAutoCache),
      measurementUnit: profile.measurementUnit === 'imperial' ? 'imperial' : 'metric',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePublicRecipes(
  onData: (recipes: Recipe[]) => void,
  onError: (err: unknown) => void
) {
  const path = 'recipes';
  const q = query(collection(db, 'recipes'), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Recipe[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          authorId: data.authorId,
          authorName: data.authorName || 'Chef',
          title: data.title,
          description: data.description,
          imageUrl: data.imageUrl || '',
          category: data.category,
          cuisine: data.cuisine || 'Contemporary',
          difficulty: data.difficulty || 'Easy',
          prepMinutes: Number(data.prepMinutes || 0),
          cookMinutes: Number(data.cookMinutes || 0),
          servings: Number(data.servings || 2),
          dietaryTags: Array.isArray(data.dietaryTags) ? data.dietaryTags : [],
          ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
          steps: Array.isArray(data.steps) ? data.steps : [],
          isPublic: Boolean(data.isPublic),
          version: Number(data.version || 1),
          clientUpdatedAt: Number(data.clientUpdatedAt || 0),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
          syncStatus: d.metadata.hasPendingWrites ? 'pending' : 'synced',
        };
      });
      onData(list);
    },
    (err) => {
      onError(err);
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeUserRecipes(
  userId: string,
  onData: (recipes: Recipe[]) => void
) {
  const path = `recipes (authorId=${userId})`;
  const q = query(collection(db, 'recipes'), where('authorId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Recipe[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          authorId: data.authorId,
          authorName: data.authorName || 'Chef',
          title: data.title,
          description: data.description,
          imageUrl: data.imageUrl || '',
          category: data.category,
          cuisine: data.cuisine || 'Contemporary',
          difficulty: data.difficulty || 'Easy',
          prepMinutes: Number(data.prepMinutes || 0),
          cookMinutes: Number(data.cookMinutes || 0),
          servings: Number(data.servings || 2),
          dietaryTags: Array.isArray(data.dietaryTags) ? data.dietaryTags : [],
          ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
          steps: Array.isArray(data.steps) ? data.steps : [],
          isPublic: Boolean(data.isPublic),
          version: Number(data.version || 1),
          clientUpdatedAt: Number(data.clientUpdatedAt || 0),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
          syncStatus: d.metadata.hasPendingWrites ? 'pending' : 'synced',
        };
      });
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeFavorites(
  userId: string,
  onData: (favorites: FavoriteEntry[]) => void
) {
  const path = `users/${userId}/favorites`;
  const q = query(collection(db, 'users', userId, 'favorites'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: FavoriteEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          recipeId: data.recipeId || d.id,
          userId: data.userId,
          savedOffline: Boolean(data.savedOffline),
          titleSnapshot: data.titleSnapshot || '',
          imageUrlSnapshot: data.imageUrlSnapshot || '',
          categorySnapshot: data.categorySnapshot || 'Mains',
          totalMinutesSnapshot: Number(data.totalMinutesSnapshot || 0),
          createdAtMs: timestampToMs(data.createdAt),
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeRecentViews(
  userId: string,
  onData: (views: RecentViewEntry[]) => void
) {
  const path = `users/${userId}/recentViews`;
  const q = query(collection(db, 'users', userId, 'recentViews'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: RecentViewEntry[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            recipeId: data.recipeId || d.id,
            userId: data.userId,
            viewedAtMs: timestampToMs(data.viewedAt),
          };
        })
        .sort((a, b) => b.viewedAtMs - a.viewedAtMs);
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function upsertRecipeRemote(recipe: Recipe, authorId: string): Promise<void> {
  const cleanId = sanitizeId(recipe.id);
  const path = `recipes/${cleanId}`;
  const ref = doc(db, 'recipes', cleanId);
  const payload = sanitizeRecipePayload(recipe, authorId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      // Conflict guard: avoid overwriting newer remote edits if remote clientUpdatedAt is strictly newer
      if (
        typeof existingData.clientUpdatedAt === 'number' &&
        existingData.clientUpdatedAt > payload.clientUpdatedAt
      ) {
        return;
      }
      await updateDoc(ref, {
        authorName: payload.authorName,
        title: payload.title,
        description: payload.description,
        imageUrl: payload.imageUrl,
        category: payload.category,
        cuisine: payload.cuisine,
        difficulty: payload.difficulty,
        prepMinutes: payload.prepMinutes,
        cookMinutes: payload.cookMinutes,
        servings: payload.servings,
        dietaryTags: payload.dietaryTags,
        ingredients: payload.ingredients,
        steps: payload.steps,
        isPublic: payload.isPublic,
        version: Math.max(Number(existingData.version || 1) + 1, payload.version),
        clientUpdatedAt: payload.clientUpdatedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRecipeRemote(recipeId: string): Promise<void> {
  const cleanId = sanitizeId(recipeId);
  const path = `recipes/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'recipes', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setFavoriteRemote(entry: FavoriteEntry): Promise<void> {
  const cleanUserId = sanitizeId(entry.userId);
  const cleanRecipeId = sanitizeId(entry.recipeId);
  const path = `users/${cleanUserId}/favorites/${cleanRecipeId}`;
  const ref = doc(db, 'users', cleanUserId, 'favorites', cleanRecipeId);

  try {
    const existing = await getDoc(ref);
    const snapshotFields = {
      savedOffline: Boolean(entry.savedOffline),
      titleSnapshot: entry.titleSnapshot.trim().slice(0, 120),
      imageUrlSnapshot: entry.imageUrlSnapshot.trim().slice(0, 800),
      categorySnapshot: entry.categorySnapshot.trim().slice(0, 40),
      totalMinutesSnapshot: Math.max(0, Math.min(2040, Math.round(entry.totalMinutesSnapshot))),
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, snapshotFields);
    } else {
      await setDoc(ref, {
        recipeId: cleanRecipeId,
        userId: cleanUserId,
        ...snapshotFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeFavoriteRemote(userId: string, recipeId: string): Promise<void> {
  const cleanUserId = sanitizeId(userId);
  const cleanRecipeId = sanitizeId(recipeId);
  const path = `users/${cleanUserId}/favorites/${cleanRecipeId}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUserId, 'favorites', cleanRecipeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordRecentViewRemote(userId: string, recipeId: string): Promise<void> {
  const cleanUserId = sanitizeId(userId);
  const cleanRecipeId = sanitizeId(recipeId);
  const path = `users/${cleanUserId}/recentViews/${cleanRecipeId}`;
  const ref = doc(db, 'users', cleanUserId, 'recentViews', cleanRecipeId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, { viewedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        recipeId: cleanRecipeId,
        userId: cleanUserId,
        viewedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function executeQueuedOperation(
  op: QueuedSyncOperation,
  currentUserId: string
): Promise<void> {
  switch (op.type) {
    case 'UPSERT_RECIPE':
      await upsertRecipeRemote(op.payload as Recipe, currentUserId);
      return;
    case 'DELETE_RECIPE':
      await deleteRecipeRemote(op.targetId);
      return;
    case 'SET_FAVORITE':
      await setFavoriteRemote(op.payload as FavoriteEntry);
      return;
    case 'REMOVE_FAVORITE':
      await removeFavoriteRemote(currentUserId, op.targetId);
      return;
    case 'UPDATE_PROFILE':
      await updateUserProfileRemote(op.payload as UserProfile);
      return;
    case 'RECORD_VIEW':
      await recordRecentViewRemote(currentUserId, op.targetId);
      return;
  }
}
