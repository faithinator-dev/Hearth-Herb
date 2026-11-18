import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/recipe_model.dart';
import 'state_views.dart';

class RecipeCard extends StatelessWidget {
  final RecipeModel recipe;
  final bool isFavorited;
  final VoidCallback onTap;
  final VoidCallback onToggleFavorite;

  const RecipeCard({
    super.key,
    required this.recipe,
    required this.isFavorited,
    required this.onTap,
    required this.onToggleFavorite,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                AspectRatio(
                  aspectRatio: 4 / 3,
                  child: ResilientRecipeImage(imageUrl: recipe.imageUrl),
                ),
                Positioned(
                  top: 8,
                  right: 8,
                  child: Material(
                    color: Colors.white.withValues(alpha: 0.92),
                    shape: const CircleBorder(),
                    child: IconButton(
                      constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                      icon: Icon(
                        isFavorited ? Icons.favorite : Icons.favorite_border,
                        color: isFavorited ? AppTheme.accent : AppTheme.ink,
                        size: 20,
                      ),
                      onPressed: onToggleFavorite,
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        recipe.category,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.accent,
                        ),
                      ),
                      if (recipe.hasPendingWrites)
                        const Text(
                          'Queued',
                          style: TextStyle(fontSize: 11, color: AppTheme.warning),
                        ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    recipe.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 17),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${recipe.totalMinutes} min · ${recipe.difficulty} · ${recipe.servings} servings',
                    style: const TextStyle(fontSize: 12, color: AppTheme.mutedInk),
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
