import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/recipe_model.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../shared/widgets/state_views.dart';

class RecipeDetailScreen extends ConsumerStatefulWidget {
  final String recipeId;
  final RecipeModel? initialRecipe;

  const RecipeDetailScreen({
    super.key,
    required this.recipeId,
    this.initialRecipe,
  });

  @override
  ConsumerState<RecipeDetailScreen> createState() => _RecipeDetailScreenState();
}

class _RecipeDetailScreenState extends ConsumerState<RecipeDetailScreen> {
  double _multiplier = 1.0;
  final Set<String> _checkedIngredients = {};
  final Set<int> _completedSteps = {};

  @override
  void initState() {
    super.initState();
    Future.microtask(() {
      final uid = ref.read(authStateProvider).valueOrNull?.uid;
      ref.read(recipeRepositoryProvider).recordRecentView(uid, widget.recipeId);
    });
  }

  @override
  Widget build(BuildContext context) {
    final publicRecipes = ref.watch(publicRecipesProvider).valueOrNull ?? const [];
    final myRecipes = ref.watch(myRecipesProvider).valueOrNull ?? const [];
    final recipe = widget.initialRecipe ??
        [...myRecipes, ...publicRecipes].where((r) => r.id == widget.recipeId).firstOrNull;

    if (recipe == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const EmptyStateView(
          icon: Icons.restaurant,
          title: 'Recipe not found',
          message: 'It may have been removed or is unavailable offline.',
        ),
      );
    }

    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;
    final favorites = ref.watch(favoritesProvider).valueOrNull ?? const [];
    final isFav = favorites.any((f) => f.recipeId == recipe.id);
    final isAuthor = user != null && user.uid == recipe.authorId;

    return Scaffold(
      appBar: AppBar(
        title: Text(recipe.category),
        actions: [
          IconButton(
            icon: Icon(isFav ? Icons.favorite : Icons.favorite_border, color: isFav ? AppTheme.accent : null),
            onPressed: () async {
              if (user == null) {
                context.push('/auth');
                return;
              }
              await ref.read(recipeRepositoryProvider).toggleFavorite(
                    userId: user.uid,
                    recipe: recipe,
                    currentlyFavorited: isFav,
                    autoCacheOffline: profile?.offlineAutoCache ?? true,
                  );
            },
          ),
          if (isAuthor) ...[
            IconButton(
              icon: const Icon(Icons.edit_outlined),
              onPressed: () => context.push('/recipe/edit', extra: recipe),
            ),
            IconButton(
              icon: const Icon(Icons.delete_outline),
              onPressed: () async {
                final confirmed = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    title: const Text('Delete Recipe'),
                    content: Text('Delete "${recipe.title}" permanently?'),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                      FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Delete')),
                    ],
                  ),
                );
                if (confirmed == true && context.mounted) {
                  await ref.read(recipeRepositoryProvider).deleteRecipe(recipe.id);
                  if (context.mounted) context.pop();
                }
              },
            ),
          ],
        ],
      ),
      body: ListView(
        children: [
          AspectRatio(
            aspectRatio: 16 / 10,
            child: ResilientRecipeImage(imageUrl: recipe.imageUrl),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${recipe.cuisine} · By ${recipe.authorName}',
                  style: const TextStyle(fontSize: 12, color: AppTheme.mutedInk),
                ),
                const SizedBox(height: 6),
                Text(recipe.title, style: Theme.of(context).textTheme.displayLarge),
                const SizedBox(height: 10),
                Text(recipe.description, style: Theme.of(context).textTheme.bodyLarge),
                const SizedBox(height: 16),
                Text(
                  'Prep ${recipe.prepMinutes}m · Cook ${recipe.cookMinutes}m · Total ${recipe.totalMinutes}m · ${recipe.difficulty}',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: AppTheme.accent),
                ),
                const Divider(height: 36),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Ingredients', style: Theme.of(context).textTheme.headlineMedium),
                    SegmentedButton<double>(
                      segments: const [
                        ButtonSegment(value: 0.5, label: Text('0.5×')),
                        ButtonSegment(value: 1.0, label: Text('1×')),
                        ButtonSegment(value: 2.0, label: Text('2×')),
                      ],
                      selected: {_multiplier},
                      onSelectionChanged: (sel) => setState(() => _multiplier = sel.first),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                ...recipe.ingredients.map((ing) {
                  final checked = _checkedIngredients.contains(ing.id);
                  final scaled = (ing.amount * _multiplier).toStringAsFixed(1).replaceAll('.0', '');
                  return CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    value: checked,
                    onChanged: (v) {
                      setState(() {
                        if (v == true) {
                          _checkedIngredients.add(ing.id);
                        } else {
                          _checkedIngredients.remove(ing.id);
                        }
                      });
                    },
                    title: Text(
                      '$scaled ${ing.unit} ${ing.name}',
                      style: TextStyle(
                        decoration: checked ? TextDecoration.lineThrough : null,
                        color: checked ? AppTheme.mutedInk : AppTheme.ink,
                      ),
                    ),
                  );
                }),
                const Divider(height: 36),
                Text('Preparation Steps', style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: 12),
                ...recipe.steps.asMap().entries.map((entry) {
                  final idx = entry.key;
                  final step = entry.value;
                  final done = _completedSteps.contains(idx);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () {
                        setState(() {
                          if (done) {
                            _completedSteps.remove(idx);
                          } else {
                            _completedSteps.add(idx);
                          }
                        });
                      },
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: done ? AppTheme.surfaceMuted : AppTheme.surface,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppTheme.border),
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            CircleAvatar(
                              radius: 14,
                              backgroundColor: done ? AppTheme.accent : AppTheme.surfaceMuted,
                              child: Text(
                                '${idx + 1}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: done ? Colors.white : AppTheme.ink,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                step,
                                style: TextStyle(
                                  fontSize: 15,
                                  decoration: done ? TextDecoration.lineThrough : null,
                                  color: done ? AppTheme.mutedInk : AppTheme.ink,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
