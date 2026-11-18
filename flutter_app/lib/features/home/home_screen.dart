import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/recipe_model.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../data/services/offline_sync_service.dart';
import '../../shared/widgets/recipe_card.dart';
import '../../shared/widgets/state_views.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final recipesAsync = ref.watch(publicRecipesProvider);
    final favorites = ref.watch(favoritesProvider).valueOrNull ?? const [];
    final favIds = favorites.map((f) => f.recipeId).toSet();
    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;
    final isOnline = ref.watch(connectivityStreamProvider).valueOrNull ?? true;
    final pendingOps = ref.watch(offlineSyncControllerProvider);
    final recentIds = ref.watch(offlineSyncServiceProvider).getRecentViewIds();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Hearth & Herb'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_circle_outline),
            tooltip: 'New Recipe',
            onPressed: () => context.push(user != null ? '/recipe/new' : '/auth'),
          ),
        ],
      ),
      body: Column(
        children: [
          if (!isOnline || pendingOps > 0)
            OfflineStatusBanner(
              pendingCount: pendingOps,
              onRetrySync: isOnline
                  ? () async {
                      await ref.read(offlineSyncServiceProvider).flushQueue();
                      ref.read(offlineSyncControllerProvider.notifier).refreshCount();
                    }
                  : null,
            ),
          Expanded(
            child: recipesAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => ErrorStateView(
                message: err.toString(),
                onRetry: () => ref.invalidate(publicRecipesProvider),
              ),
              data: (recipes) {
                if (recipes.isEmpty) {
                  return EmptyStateView(
                    icon: Icons.restaurant_menu,
                    title: 'Your kitchen table awaits',
                    message: 'Add your first recipe to start building a seasonal collection.',
                    actionLabel: 'Create Recipe',
                    onAction: () => context.push(user != null ? '/recipe/new' : '/auth'),
                  );
                }

                final featured = recipes.first;
                final recentRecipes = recentIds
                    .map((id) => recipes.where((r) => r.id == id).firstOrNull)
                    .whereType<RecipeModel>()
                    .take(5)
                    .toList();

                Future<void> handleFav(RecipeModel recipe) async {
                  if (user == null) {
                    context.push('/auth');
                    return;
                  }
                  await ref.read(recipeRepositoryProvider).toggleFavorite(
                        userId: user.uid,
                        recipe: recipe,
                        currentlyFavorited: favIds.contains(recipe.id),
                        autoCacheOffline: profile?.offlineAutoCache ?? true,
                      );
                  ref.read(offlineSyncControllerProvider.notifier).refreshCount();
                }

                return CustomScrollView(
                  slivers: [
                    // Hero Section
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                        child: _HeroRecipeCard(
                          recipe: featured,
                          onTap: () => context.push('/recipe/${featured.id}', extra: featured),
                        ),
                      ),
                    ),

                    // Category Cards
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: Text(
                          'Explore by Category',
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                      ),
                    ),
                    SliverToBoxAdapter(
                      child: SizedBox(
                        height: 98,
                        child: ListView.separated(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                          scrollDirection: Axis.horizontal,
                          itemCount: kRecipeCategories.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 10),
                          itemBuilder: (context, idx) {
                            final cat = kRecipeCategories[idx];
                            final count = recipes.where((r) => r.category == cat).length;
                            return InkWell(
                              borderRadius: BorderRadius.circular(14),
                              onTap: () => context.go('/search?category=${Uri.encodeComponent(cat)}'),
                              child: Container(
                                width: 136,
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: AppTheme.surface,
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(color: AppTheme.border),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      cat,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                                    ),
                                    Text(
                                      '$count recipes',
                                      style: const TextStyle(fontSize: 12, color: AppTheme.mutedInk),
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    ),

                    // Recently Viewed
                    if (recentRecipes.isNotEmpty) ...[
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
                          child: Text(
                            'Recently Viewed',
                            style: Theme.of(context).textTheme.headlineMedium,
                          ),
                        ),
                      ),
                      SliverToBoxAdapter(
                        child: SizedBox(
                          height: 270,
                          child: ListView.separated(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            scrollDirection: Axis.horizontal,
                            itemCount: recentRecipes.length,
                            separatorBuilder: (_, __) => const SizedBox(width: 12),
                            itemBuilder: (context, idx) {
                              final r = recentRecipes[idx];
                              return SizedBox(
                                width: 220,
                                child: RecipeCard(
                                  recipe: r,
                                  isFavorited: favIds.contains(r.id),
                                  onTap: () => context.push('/recipe/${r.id}', extra: r),
                                  onToggleFavorite: () => handleFav(r),
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                    ],

                    // Newly Added Grid
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(16, 20, 16, 12),
                        child: Text(
                          'Newly Added',
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                      ),
                    ),
                    SliverPadding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 28),
                      sliver: SliverGrid(
                        gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                          maxCrossAxisExtent: 340,
                          mainAxisSpacing: 14,
                          crossAxisSpacing: 14,
                          childAspectRatio: 0.78,
                        ),
                        delegate: SliverChildBuilderDelegate(
                          (context, idx) {
                            final r = recipes[idx];
                            return RecipeCard(
                              recipe: r,
                              isFavorited: favIds.contains(r.id),
                              onTap: () => context.push('/recipe/${r.id}', extra: r),
                              onToggleFavorite: () => handleFav(r),
                            );
                          },
                          childCount: recipes.length,
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroRecipeCard extends StatelessWidget {
  final RecipeModel recipe;
  final VoidCallback onTap;

  const _HeroRecipeCard({required this.recipe, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: 16 / 9,
              child: ResilientRecipeImage(imageUrl: recipe.imageUrl),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Featured Today · ${recipe.cuisine} · ${recipe.category}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.accent,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(recipe.title, style: Theme.of(context).textTheme.headlineMedium),
                  const SizedBox(height: 8),
                  Text(
                    recipe.description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 14),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '${recipe.totalMinutes} min · ${recipe.servings} servings · ${recipe.difficulty}',
                        style: const TextStyle(fontSize: 12, color: AppTheme.mutedInk),
                      ),
                      FilledButton(onPressed: onTap, child: const Text('Start Cooking')),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
