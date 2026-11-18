import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/recipe_model.dart';
import '../services/offline_sync_service.dart';
import 'auth_repository.dart';

class RecipeRepository {
  final FirebaseFirestore _db = FirebaseFirestore.instance;
  final OfflineSyncService _syncService;

  RecipeRepository(this._syncService);

  Stream<List<RecipeModel>> watchPublicRecipes() {
    return _db
        .collection('recipes')
        .where('isPublic', isEqualTo: true)
        .orderBy('updatedAt', descending: true)
        .snapshots(includeMetadataChanges: true)
        .map((snap) => snap.docs.map(RecipeModel.fromFirestore).toList());
  }

  Stream<List<RecipeModel>> watchMyRecipes(String uid) {
    return _db
        .collection('recipes')
        .where('authorId', isEqualTo: uid)
        .orderBy('updatedAt', descending: true)
        .snapshots(includeMetadataChanges: true)
        .map((snap) => snap.docs.map(RecipeModel.fromFirestore).toList());
  }

  Stream<List<FavoriteEntryModel>> watchFavorites(String uid) {
    return _db
        .collection('users')
        .doc(uid)
        .collection('favorites')
        .where('userId', isEqualTo: uid)
        .snapshots()
        .map((snap) => snap.docs.map(FavoriteEntryModel.fromFirestore).toList());
  }

  Future<bool> _isConnected() async {
    final res = await Connectivity().checkConnectivity();
    return res.any((r) => r != ConnectivityResult.none);
  }

  Future<void> saveRecipe(RecipeModel recipe, {required bool isNew}) async {
    // Pre-cache URL image locally for offline access
    if (recipe.imageUrl.isNotEmpty) {
      DefaultCacheManager().downloadFile(recipe.imageUrl).ignore();
    }

    final connected = await _isConnected();
    if (!connected) {
      await _syncService.enqueue(
        type: 'UPSERT_RECIPE',
        targetId: recipe.id,
        payload: recipe.toJsonMap(),
      );
      return;
    }

    final docRef = _db.collection('recipes').doc(recipe.id);
    if (isNew) {
      await docRef.set(recipe.toFirestoreCreateMap());
    } else {
      await docRef.update(recipe.toFirestoreUpdateMap());
    }
  }

  Future<void> deleteRecipe(String recipeId) async {
    final connected = await _isConnected();
    if (!connected) {
      await _syncService.enqueue(
        type: 'DELETE_RECIPE',
        targetId: recipeId,
        payload: <String, dynamic>{},
      );
      return;
    }
    await _db.collection('recipes').doc(recipeId).delete();
  }

  Future<void> toggleFavorite({
    required String userId,
    required RecipeModel recipe,
    required bool currentlyFavorited,
    required bool autoCacheOffline,
  }) async {
    final connected = await _isConnected();
    if (currentlyFavorited) {
      if (!connected) {
        await _syncService.enqueue(
          type: 'REMOVE_FAVORITE',
          targetId: recipe.id,
          payload: <String, dynamic>{},
        );
        return;
      }
      await _db.collection('users').doc(userId).collection('favorites').doc(recipe.id).delete();
      return;
    }

    if (autoCacheOffline && recipe.imageUrl.isNotEmpty) {
      DefaultCacheManager().downloadFile(recipe.imageUrl).ignore();
    }

    final payload = {
      'recipeId': recipe.id,
      'userId': userId,
      'savedOffline': autoCacheOffline,
      'titleSnapshot': recipe.title,
      'imageUrlSnapshot': recipe.imageUrl,
      'categorySnapshot': recipe.category,
      'totalMinutesSnapshot': recipe.totalMinutes,
    };

    if (!connected) {
      await _syncService.enqueue(
        type: 'SET_FAVORITE',
        targetId: recipe.id,
        payload: payload,
      );
      return;
    }

    await _db.collection('users').doc(userId).collection('favorites').doc(recipe.id).set({
      ...payload,
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> recordRecentView(String? userId, String recipeId) async {
    await _syncService.recordRecentViewLocally(recipeId);
    if (userId == null) return;

    final connected = await _isConnected();
    if (!connected) return;

    await _db.collection('users').doc(userId).collection('recentViews').doc(recipeId).set({
      'recipeId': recipeId,
      'userId': userId,
      'viewedAt': FieldValue.serverTimestamp(),
    });
  }

  Future<void> preCacheRecipeImages(List<RecipeModel> recipes) async {
    for (final r in recipes) {
      if (r.imageUrl.isNotEmpty) {
        await DefaultCacheManager().downloadFile(r.imageUrl).catchError((_) => null);
      }
    }
  }
}

final recipeRepositoryProvider = Provider<RecipeRepository>((ref) {
  return RecipeRepository(ref.watch(offlineSyncServiceProvider));
});

final publicRecipesProvider = StreamProvider<List<RecipeModel>>((ref) {
  return ref.watch(recipeRepositoryProvider).watchPublicRecipes();
});

final myRecipesProvider = StreamProvider<List<RecipeModel>>((ref) {
  final user = ref.watch(authStateProvider).valueOrNull;
  if (user == null) return Stream.value(const []);
  return ref.watch(recipeRepositoryProvider).watchMyRecipes(user.uid);
});

final favoritesProvider = StreamProvider<List<FavoriteEntryModel>>((ref) {
  final user = ref.watch(authStateProvider).valueOrNull;
  if (user == null) return Stream.value(const []);
  return ref.watch(recipeRepositoryProvider).watchFavorites(user.uid);
});
