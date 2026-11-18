import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../data/models/recipe_model.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../shared/widgets/recipe_card.dart';
import '../../shared/widgets/state_views.dart';

class SearchScreen extends ConsumerStatefulWidget {
  final String? initialCategory;

  const SearchScreen({super.key, this.initialCategory});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _searchCtrl = TextEditingController();
  String _selectedCategory = 'All';
  String _selectedDifficulty = 'All';
  int? _maxMinutes;

  @override
  void initState() {
    super.initState();
    if (widget.initialCategory != null) {
      _selectedCategory = widget.initialCategory!;
    }
  }

  @override
  void didUpdateWidget(covariant SearchScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialCategory != null && widget.initialCategory != oldWidget.initialCategory) {
      _selectedCategory = widget.initialCategory!;
    }
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final recipesAsync = ref.watch(publicRecipesProvider);
    final favorites = ref.watch(favoritesProvider).valueOrNull ?? const [];
    final favIds = favorites.map((f) => f.recipeId).toSet();
    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;

    return Scaffold(
      appBar: AppBar(title: const Text('Search & Discover')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Column(
              children: [
                TextField(
                  controller: _searchCtrl,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'Search titles, ingredients, or cuisine...',
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchCtrl.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear),
                            onPressed: () {
                              _searchCtrl.clear();
                              setState(() {});
                            },
                          )
                        : null,
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 40,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      _FilterButton(
                        label: 'All',
                        selected: _selectedCategory == 'All',
                        onTap: () => setState(() => _selectedCategory = 'All'),
                      ),
                      ...kRecipeCategories.map(
                        (cat) => _FilterButton(
                          label: cat,
                          selected: _selectedCategory == cat,
                          onTap: () => setState(() => _selectedCategory = cat),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _selectedDifficulty,
                        decoration: const InputDecoration(
                          labelText: 'Difficulty',
                          contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        items: const ['All', 'Easy', 'Medium', 'Challenging']
                            .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                            .toList(),
                        onChanged: (v) => setState(() => _selectedDifficulty = v ?? 'All'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: DropdownButtonFormField<int?>(
                        value: _maxMinutes,
                        decoration: const InputDecoration(
                          labelText: 'Max Time',
                          contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        ),
                        items: const [
                          DropdownMenuItem(value: null, child: Text('Any')),
                          DropdownMenuItem(value: 20, child: Text('<= 20m')),
                          DropdownMenuItem(value: 45, child: Text('<= 45m')),
                        ],
                        onChanged: (v) => setState(() => _maxMinutes = v),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: recipesAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => ErrorStateView(
                message: err.toString(),
                onRetry: () => ref.invalidate(publicRecipesProvider),
              ),
              data: (recipes) {
                final q = _searchCtrl.text.trim().toLowerCase();
                final filtered = recipes.where((r) {
                  if (_selectedCategory != 'All' && r.category != _selectedCategory) return false;
                  if (_selectedDifficulty != 'All' && r.difficulty != _selectedDifficulty) return false;
                  if (_maxMinutes != null && r.totalMinutes > _maxMinutes!) return false;
                  if (q.isEmpty) return true;
                  return r.title.toLowerCase().contains(q) ||
                      r.cuisine.toLowerCase().contains(q) ||
                      r.ingredients.any((i) => i.name.toLowerCase().contains(q));
                }).toList();

                if (filtered.isEmpty) {
                  return EmptyStateView(
                    icon: Icons.search_off,
                    title: 'No recipes matched',
                    message: 'Try resetting your category or time filters.',
                    actionLabel: 'Clear Filters',
                    onAction: () => setState(() {
                      _searchCtrl.clear();
                      _selectedCategory = 'All';
                      _selectedDifficulty = 'All';
                      _maxMinutes = null;
                    }),
                  );
                }

                return GridView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                    maxCrossAxisExtent: 340,
                    mainAxisSpacing: 14,
                    crossAxisSpacing: 14,
                    childAspectRatio: 0.78,
                  ),
                  itemCount: filtered.length,
                  itemBuilder: (context, idx) {
                    final r = filtered[idx];
                    return RecipeCard(
                      recipe: r,
                      isFavorited: favIds.contains(r.id),
                      onTap: () => context.push('/recipe/${r.id}', extra: r),
                      onToggleFavorite: () async {
                        if (user == null) {
                          context.push('/auth');
                          return;
                        }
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
          ),
        ],
      ),
    );
  }
}

class _FilterButton extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FilterButton({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
      ),
    );
  }
}
