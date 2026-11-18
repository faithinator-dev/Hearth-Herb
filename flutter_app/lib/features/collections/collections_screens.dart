import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../shared/widgets/recipe_card.dart';
import '../../shared/widgets/state_views.dart';

class MyRecipesScreen extends ConsumerWidget {
  const MyRecipesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final myRecipesAsync = ref.watch(myRecipesProvider);
    final favorites = ref.watch(favoritesProvider).valueOrNull ?? const [];
    final favIds = favorites.map((f) => f.recipeId).toSet();
    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Recipes'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () => context.push('/recipe/new'),
          ),
        ],
      ),
      body: myRecipesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => ErrorStateView(
          message: err.toString(),
          onRetry: () => ref.invalidate(myRecipesProvider),
        ),
        data: (recipes) {
          if (recipes.isEmpty) {
            return EmptyStateView(
              icon: Icons.menu_book_outlined,
              title: 'No authored recipes yet',
              message: 'Create your first dish to save it to your personal cookbook.',
              actionLabel: 'Add Recipe',
              onAction: () => context.push('/recipe/new'),
            );
          }

          return GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 340,
              mainAxisSpacing: 14,
              crossAxisSpacing: 14,
              childAspectRatio: 0.78,
            ),
            itemCount: recipes.length,
            itemBuilder: (context, idx) {
              final r = recipes[idx];
              return RecipeCard(
                recipe: r,
                isFavorited: favIds.contains(r.id),
                onTap: () => context.push('/recipe/${r.id}', extra: r),
                onToggleFavorite: () async {
                  if (user == null) return;
                  await ref.read(recipeRepositoryProvider).toggleFavorite(
                        userId: user.uid,
                        recipe: r,
                        currentlyFavorited: favIds.contains(r.id),
                        autoCacheOffline: profile?.offlineAutoCache ?? true,
                      );
                },
              );
            },
          );
        },
      ),
    );
  }
}

class FavoritesScreen extends ConsumerWidget {
  const FavoritesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final favAsync = ref.watch(favoritesProvider);
    final publicRecipes = ref.watch(publicRecipesProvider).valueOrNull ?? const [];
    final myRecipes = ref.watch(myRecipesProvider).valueOrNull ?? const [];
    final allRecipes = [...myRecipes, ...publicRecipes];
    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;

    return Scaffold(
      appBar: AppBar(title: const Text('Favorites')),
      body: favAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => ErrorStateView(
          message: err.toString(),
          onRetry: () => ref.invalidate(favoritesProvider),
        ),
        data: (favs) {
          final favIds = favs.map((f) => f.recipeId).toSet();
          final matched = allRecipes.where((r) => favIds.contains(r.id)).toList();

          if (matched.isEmpty) {
            return EmptyStateView(
              icon: Icons.favorite_border,
              title: 'No favorites saved yet',
              message: 'Tap the heart on any recipe to keep it ready for offline cooking.',
              actionLabel: 'Explore Recipes',
              onAction: () => context.go('/home'),
            );
          }

          return GridView.builder(
            padding: const EdgeInsets.all(16),
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 340,
              mainAxisSpacing: 14,
              crossAxisSpacing: 14,
              childAspectRatio: 0.78,
            ),
            itemCount: matched.length,
            itemBuilder: (context, idx) {
              final r = matched[idx];
              return RecipeCard(
                recipe: r,
                isFavorited: true,
                onTap: () => context.push('/recipe/${r.id}', extra: r),
                onToggleFavorite: () async {
                  if (user == null) return;
                  await ref.read(recipeRepositoryProvider).toggleFavorite(
                        userId: user.uid,
                        recipe: r,
                        currentlyFavorited: true,
                        autoCacheOffline: profile?.offlineAutoCache ?? true,
                      );
                },
              );
            },
          );
        },
      ),
    );
  }
}
