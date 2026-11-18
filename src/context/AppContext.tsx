import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { SEED_RECIPES } from '../data/seedRecipes';
import { auth, googleProvider } from '../services/firebase';
import {
  deleteRecipeRemote,
  ensureUserProfile,
  executeQueuedOperation,
  recordRecentViewRemote,
  removeFavoriteRemote,
  sanitizeId,
  setFavoriteRemote,
  subscribeFavorites,
  subscribePublicRecipes,
  subscribeRecentViews,
  subscribeUserRecipes,
  updateUserProfileRemote,
  upsertRecipeRemote,
} from '../services/recipeService';
import {
  cacheRecipeImageUrl,
  dequeueSyncOperation,
  enqueueSyncOperation,
  getCachedImageCount,
  loadLocalSnapshot,
  loadSyncQueue,
  saveLocalSnapshot,
} from '../services/syncEngine';
import {
  FavoriteEntry,
  QueuedSyncOperation,
  RecentViewEntry,
  Recipe,
  UserProfile,
} from '../types/recipe';

export type AppTab = 'home' | 'search' | 'my-recipes' | 'favorites' | 'profile' | 'flutter';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  showOnboarding: boolean;
  completeOnboarding: () => void;
  replayOnboarding: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  recipes: Recipe[];
  favorites: FavoriteEntry[];
  recentRecipeIds: string[];
  isLoadingRecipes: boolean;
  recipesError: string | null;
  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  syncQueue: QueuedSyncOperation[];
  isSyncing: boolean;
  cachedImageCount: number;
  selectedRecipe: Recipe | null;
  openRecipeDetail: (recipe: Recipe) => void;
  closeRecipeDetail: () => void;
  editingRecipe: Recipe | null;
  isFormOpen: boolean;
  openCreateForm: () => void;
  openEditForm: (recipe: Recipe) => void;
  closeForm: () => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveRecipe: (draft: Omit<Recipe, 'id' | 'authorId' | 'authorName' | 'version' | 'clientUpdatedAt' | 'createdAtMs' | 'updatedAtMs'> & { id?: string }) => Promise<void>;
  deleteRecipe: (recipeId: string) => Promise<void>;
  toggleFavorite: (recipe: Recipe) => Promise<void>;
  toggleOfflineSave: (recipe: Recipe) => Promise<void>;
  updateProfile: (updated: UserProfile) => Promise<void>;
  cacheAllFavoritesOffline: () => Promise<void>;
  flushSyncQueue: () => Promise<void>;
  toast: ToastMessage | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const ONBOARDING_STORAGE_KEY = 'hh_onboarding_completed_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [publicRecipes, setPublicRecipes] = useState<Recipe[]>(() =>
    loadLocalSnapshot<Recipe[]>('recipes', [])
  );
  const [userRecipes, setUserRecipes] = useState<Recipe[]>([]);
  const [localOptimisticRecipes, setLocalOptimisticRecipes] = useState<Record<string, Recipe>>({});
  const [deletedRecipeIds, setDeletedRecipeIds] = useState<Record<string, boolean>>({});
  const [favorites, setFavorites] = useState<FavoriteEntry[]>(() =>
    loadLocalSnapshot<FavoriteEntry[]>('favorites', [])
  );
  const [recentViews, setRecentViews] = useState<RecentViewEntry[]>(() =>
    loadLocalSnapshot<RecentViewEntry[]>('recent', [])
  );

  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [recipesError, setRecipesError] = useState<string | null>(null);

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const isOnline = browserOnline && !simulatedOffline;

  const [syncQueue, setSyncQueue] = useState<QueuedSyncOperation[]>(() => loadSyncQueue());
  const [isSyncing, setIsSyncing] = useState(false);
  const [cachedImageCount, setCachedImageCount] = useState(0);

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const syncingRef = useRef(false);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      setToast({ id: String(Date.now()), text, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Monitor browser online/offline state
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Pre-cache seed recipe images on mount for instant offline access
  useEffect(() => {
    Promise.all(SEED_RECIPES.map((r) => cacheRecipeImageUrl(r.imageUrl)))
      .then(() => getCachedImageCount())
      .then(setCachedImageCount)
      .catch(() => undefined);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const userProf = await ensureUserProfile(nextUser);
          setProfile(userProf);
        } catch {
          setProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName || 'Home Cook',
            email: nextUser.email || '',
            photoUrl: nextUser.photoURL || '',
            bio: '',
            dietaryPreferences: [],
            offlineAutoCache: true,
            measurementUnit: 'metric',
            createdAtMs: Date.now(),
            updatedAtMs: Date.now(),
          });
        }
      } else {
        setProfile(null);
        setUserRecipes([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Public recipes real-time subscription
  useEffect(() => {
    setIsLoadingRecipes(true);
    const unsub = subscribePublicRecipes(
      (remote) => {
        setPublicRecipes(remote);
        saveLocalSnapshot('recipes', remote);
        setIsLoadingRecipes(false);
        setRecipesError(null);
      },
      (err) => {
        setIsLoadingRecipes(false);
        setRecipesError(
          err instanceof Error ? err.message : 'Unable to reach cloud recipe feed. Showing cached dishes.'
        );
      }
    );
    return unsub;
  }, []);

  // User-owned recipes, favorites, and recent views subscriptions (only when authenticated)
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubOwn = subscribeUserRecipes(user.uid, (own) => {
      setUserRecipes(own);
    });
    const unsubFav = subscribeFavorites(user.uid, (favs) => {
      setFavorites(favs);
      saveLocalSnapshot('favorites', favs);
    });
    const unsubRecent = subscribeRecentViews(user.uid, (views) => {
      setRecentViews(views);
      saveLocalSnapshot('recent', views);
    });
    return () => {
      unsubOwn();
      unsubFav();
      unsubRecent();
    };
  }, [authReady, user]);

  // Flush queued offline mutations automatically when connectivity returns
  const flushSyncQueue = useCallback(async () => {
    if (!isOnline || !user || syncingRef.current) return;
    const queue = loadSyncQueue();
    if (queue.length === 0) return;

    syncingRef.current = true;
    setIsSyncing(true);
    let syncedCount = 0;

    for (const op of queue) {
      try {
        await executeQueuedOperation(op, user.uid);
        const remaining = dequeueSyncOperation(op.opKey);
        setSyncQueue(remaining);
        syncedCount += 1;
      } catch (err) {
        console.warn('Queued sync operation deferred:', op.opKey, err);
      }
    }

    if (syncedCount > 0) {
      setLocalOptimisticRecipes({});
      showToast(
        `Synchronized ${syncedCount} offline ${syncedCount === 1 ? 'change' : 'changes'} to Firebase.`,
        'success'
      );
    }

    syncingRef.current = false;
    setIsSyncing(false);
  }, [isOnline, user, showToast]);

  useEffect(() => {
    if (isOnline && user && syncQueue.length > 0) {
      void flushSyncQueue();
    }
  }, [isOnline, user, syncQueue.length, flushSyncQueue]);

  // Merged recipes: seed catalog + public Firestore recipes + user private recipes + pending optimistic edits
  const recipes = useMemo(() => {
    const map = new Map<string, Recipe>();
    for (const r of SEED_RECIPES) map.set(r.id, r);
    for (const r of publicRecipes) map.set(r.id, r);
    for (const r of userRecipes) map.set(r.id, r);
    for (const [id, opt] of Object.entries(localOptimisticRecipes)) {
      map.set(id, opt);
    }
    for (const delId of Object.keys(deletedRecipeIds)) {
      map.delete(delId);
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [publicRecipes, userRecipes, localOptimisticRecipes, deletedRecipeIds]);

  const recentRecipeIds = useMemo(() => {
    return recentViews.map((v) => v.recipeId);
  }, [recentViews]);

  const completeOnboarding = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore
    }
    setShowOnboarding(false);
  }, []);

  const replayOnboarding = useCallback(() => {
    setShowOnboarding(true);
  }, []);

  const openRecipeDetail = useCallback(
    (recipe: Recipe) => {
      setSelectedRecipe(recipe);
      const now = Date.now();
      setRecentViews((prev) => {
        const next: RecentViewEntry[] = [
          { recipeId: recipe.id, userId: user?.uid || 'guest', viewedAtMs: now },
          ...prev.filter((item) => item.recipeId !== recipe.id),
        ].slice(0, 12);
        saveLocalSnapshot('recent', next);
        return next;
      });

      if (user) {
        if (isOnline) {
          void recordRecentViewRemote(user.uid, recipe.id).catch(() => {
            setSyncQueue(enqueueSyncOperation('RECORD_VIEW', recipe.id, null));
          });
        } else {
          setSyncQueue(enqueueSyncOperation('RECORD_VIEW', recipe.id, null));
        }
      }
    },
    [user, isOnline]
  );

  const closeRecipeDetail = useCallback(() => setSelectedRecipe(null), []);

  const openCreateForm = useCallback(() => {
    if (!user) {
      setIsAuthModalOpen(true);
      showToast('Sign in with Google to publish and sync your own recipes.', 'info');
      return;
    }
    setEditingRecipe(null);
    setIsFormOpen(true);
  }, [user, showToast]);

  const openEditForm = useCallback(
    (recipe: Recipe) => {
      if (!user || recipe.authorId !== user.uid) return;
      setEditingRecipe(recipe);
      setIsFormOpen(true);
    },
    [user]
  );

  const closeForm = useCallback(() => {
    setIsFormOpen(false);
    setEditingRecipe(null);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAuthModalOpen(false);
      showToast('Signed in successfully. Cloud sync is active.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      showToast(msg, 'error');
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setActiveTab('home');
    showToast('Signed out of your account.', 'info');
  }, [showToast]);

  const saveRecipe = useCallback(
    async (
      draft: Omit<
        Recipe,
        'id' | 'authorId' | 'authorName' | 'version' | 'clientUpdatedAt' | 'createdAtMs' | 'updatedAtMs'
      > & { id?: string }
    ) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return;
      }

      const now = Date.now();
      const existing = draft.id ? recipes.find((r) => r.id === draft.id) : undefined;
      const recipeId = existing
        ? existing.id
        : sanitizeId(`rec_${user.uid.slice(0, 6)}_${now}`);

      const nextRecipe: Recipe = {
        ...draft,
        id: recipeId,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Home Cook',
        version: existing ? existing.version + 1 : 1,
        clientUpdatedAt: now,
        createdAtMs: existing ? existing.createdAtMs : now,
        updatedAtMs: now,
        syncStatus: isOnline ? 'synced' : 'pending',
      };

      // Optimistic local state + image pre-cache
      setLocalOptimisticRecipes((prev) => ({ ...prev, [recipeId]: nextRecipe }));
      if (selectedRecipe?.id === recipeId) setSelectedRecipe(nextRecipe);
      void cacheRecipeImageUrl(nextRecipe.imageUrl).then(() =>
        getCachedImageCount().then(setCachedImageCount)
      );

      setIsFormOpen(false);
      setEditingRecipe(null);

      if (isOnline) {
        try {
          await upsertRecipeRemote(nextRecipe, user.uid);
          setLocalOptimisticRecipes((prev) => {
            const copy = { ...prev };
            delete copy[recipeId];
            return copy;
          });
          showToast(existing ? 'Recipe updated and synced.' : 'Recipe published to your kitchen.', 'success');
        } catch {
          setSyncQueue(enqueueSyncOperation('UPSERT_RECIPE', recipeId, nextRecipe));
          showToast('Saved locally. Will sync automatically when reconnected.', 'warning');
        }
      } else {
        setSyncQueue(enqueueSyncOperation('UPSERT_RECIPE', recipeId, nextRecipe));
        showToast('Offline mode: recipe queued for automatic sync.', 'warning');
      }
    },
    [user, profile, recipes, isOnline, selectedRecipe, showToast]
  );

  const deleteRecipe = useCallback(
    async (recipeId: string) => {
      if (!user) return;
      setDeletedRecipeIds((prev) => ({ ...prev, [recipeId]: true }));
      if (selectedRecipe?.id === recipeId) setSelectedRecipe(null);

      if (isOnline) {
        try {
          await deleteRecipeRemote(recipeId);
          showToast('Recipe deleted.', 'info');
        } catch {
          setSyncQueue(enqueueSyncOperation('DELETE_RECIPE', recipeId, null));
          showToast('Deletion queued for sync.', 'warning');
        }
      } else {
        setSyncQueue(enqueueSyncOperation('DELETE_RECIPE', recipeId, null));
        showToast('Offline mode: deletion queued for sync.', 'warning');
      }
    },
    [user, isOnline, selectedRecipe, showToast]
  );

  const toggleFavorite = useCallback(
    async (recipe: Recipe) => {
      if (!user) {
        setIsAuthModalOpen(true);
        showToast('Sign in to save favorite recipes across devices.', 'info');
        return;
      }

      const existingFav = favorites.find((f) => f.recipeId === recipe.id);
      if (existingFav) {
        setFavorites((prev) => {
          const next = prev.filter((f) => f.recipeId !== recipe.id);
          saveLocalSnapshot('favorites', next);
          return next;
        });

        if (isOnline) {
          try {
            await removeFavoriteRemote(user.uid, recipe.id);
            showToast('Removed from Favorites.', 'info');
          } catch {
            setSyncQueue(enqueueSyncOperation('REMOVE_FAVORITE', recipe.id, null));
          }
        } else {
          setSyncQueue(enqueueSyncOperation('REMOVE_FAVORITE', recipe.id, null));
          showToast('Offline: removal queued for sync.', 'warning');
        }
        return;
      }

      const now = Date.now();
      const autoCache = profile?.offlineAutoCache ?? true;
      const newFav: FavoriteEntry = {
        recipeId: recipe.id,
        userId: user.uid,
        savedOffline: autoCache,
        titleSnapshot: recipe.title,
        imageUrlSnapshot: recipe.imageUrl,
        categorySnapshot: recipe.category,
        totalMinutesSnapshot: recipe.prepMinutes + recipe.cookMinutes,
        createdAtMs: now,
        updatedAtMs: now,
      };

      setFavorites((prev) => {
        const next = [newFav, ...prev];
        saveLocalSnapshot('favorites', next);
        return next;
      });

      if (autoCache) {
        void cacheRecipeImageUrl(recipe.imageUrl).then(() =>
          getCachedImageCount().then(setCachedImageCount)
        );
      }

      if (isOnline) {
        try {
          await setFavoriteRemote(newFav);
          showToast('Saved to Favorites & offline cache.', 'success');
        } catch {
          setSyncQueue(enqueueSyncOperation('SET_FAVORITE', recipe.id, newFav));
        }
      } else {
        setSyncQueue(enqueueSyncOperation('SET_FAVORITE', recipe.id, newFav));
        showToast('Offline: saved locally & queued for sync.', 'warning');
      }
    },
    [user, favorites, profile, isOnline, showToast]
  );

  const toggleOfflineSave = useCallback(
    async (recipe: Recipe) => {
      if (!user) {
        setIsAuthModalOpen(true);
        return;
      }
      const existingFav = favorites.find((f) => f.recipeId === recipe.id);
      const nextOffline = existingFav ? !existingFav.savedOffline : true;
      const now = Date.now();
      const entry: FavoriteEntry = {
        recipeId: recipe.id,
        userId: user.uid,
        savedOffline: nextOffline,
        titleSnapshot: recipe.title,
        imageUrlSnapshot: recipe.imageUrl,
        categorySnapshot: recipe.category,
        totalMinutesSnapshot: recipe.prepMinutes + recipe.cookMinutes,
        createdAtMs: existingFav?.createdAtMs || now,
        updatedAtMs: now,
      };

      setFavorites((prev) => {
        const filtered = prev.filter((f) => f.recipeId !== recipe.id);
        const next = [entry, ...filtered];
        saveLocalSnapshot('favorites', next);
        return next;
      });

      if (nextOffline) {
        await cacheRecipeImageUrl(recipe.imageUrl);
        setCachedImageCount(await getCachedImageCount());
      }

      if (isOnline) {
        try {
          await setFavoriteRemote(entry);
          showToast(
            nextOffline ? 'Recipe & image cached for offline cooking.' : 'Offline pin removed.',
            'success'
          );
        } catch {
          setSyncQueue(enqueueSyncOperation('SET_FAVORITE', recipe.id, entry));
        }
      } else {
        setSyncQueue(enqueueSyncOperation('SET_FAVORITE', recipe.id, entry));
        showToast('Offline: cache preference queued.', 'warning');
      }
    },
    [user, favorites, isOnline, showToast]
  );

  const updateProfile = useCallback(
    async (updated: UserProfile) => {
      setProfile(updated);
      if (!user) return;
      if (isOnline) {
        try {
          await updateUserProfileRemote(updated);
          showToast('Account settings saved.', 'success');
        } catch {
          setSyncQueue(enqueueSyncOperation('UPDATE_PROFILE', user.uid, updated));
          showToast('Settings queued for sync.', 'warning');
        }
      } else {
        setSyncQueue(enqueueSyncOperation('UPDATE_PROFILE', user.uid, updated));
        showToast('Offline: settings queued for sync.', 'warning');
      }
    },
    [user, isOnline, showToast]
  );

  const cacheAllFavoritesOffline = useCallback(async () => {
    const favIds = new Set(favorites.map((f) => f.recipeId));
    const targets = recipes.filter((r) => favIds.has(r.id) || r.isSeeded);
    await Promise.all(targets.map((r) => cacheRecipeImageUrl(r.imageUrl)));
    const count = await getCachedImageCount();
    setCachedImageCount(count);
    showToast(`Cached ${count} recipe images for offline kitchen access.`, 'success');
  }, [favorites, recipes, showToast]);

  const value: AppContextValue = {
    user,
    profile,
    authReady,
    showOnboarding,
    completeOnboarding,
    replayOnboarding,
    activeTab,
    setActiveTab,
    recipes,
    favorites,
    recentRecipeIds,
    isLoadingRecipes,
    recipesError,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    syncQueue,
    isSyncing,
    cachedImageCount,
    selectedRecipe,
    openRecipeDetail,
    closeRecipeDetail,
    editingRecipe,
    isFormOpen,
    openCreateForm,
    openEditForm,
    closeForm,
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => setIsAuthModalOpen(false),
    signInWithGoogle,
    logout,
    saveRecipe,
    deleteRecipe,
    toggleFavorite,
    toggleOfflineSave,
    updateProfile,
    cacheAllFavoritesOffline,
    flushSyncQueue,
    toast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
