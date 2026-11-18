import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';
import '../../data/models/recipe_model.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../data/services/offline_sync_service.dart';

class RecipeFormScreen extends ConsumerStatefulWidget {
  final RecipeModel? existingRecipe;

  const RecipeFormScreen({super.key, this.existingRecipe});

  @override
  ConsumerState<RecipeFormScreen> createState() => _RecipeFormScreenState();
}

class _RecipeFormScreenState extends ConsumerState<RecipeFormScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _titleCtrl;
  late final TextEditingController _descCtrl;
  late final TextEditingController _imageUrlCtrl;
  late final TextEditingController _cuisineCtrl;
  late String _category;
  late String _difficulty;
  late int _prepMinutes;
  late int _cookMinutes;
  late int _servings;
  late bool _isPublic;
  late List<IngredientModel> _ingredients;
  late List<TextEditingController> _stepCtrls;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final r = widget.existingRecipe;
    _titleCtrl = TextEditingController(text: r?.title ?? '');
    _descCtrl = TextEditingController(text: r?.description ?? '');
    _imageUrlCtrl = TextEditingController(text: r?.imageUrl ?? '');
    _cuisineCtrl = TextEditingController(text: r?.cuisine ?? 'Contemporary');
    _category = r?.category ?? kRecipeCategories.first;
    _difficulty = r?.difficulty ?? 'Easy';
    _prepMinutes = r?.prepMinutes ?? 15;
    _cookMinutes = r?.cookMinutes ?? 20;
    _servings = r?.servings ?? 4;
    _isPublic = r?.isPublic ?? true;
    _ingredients = r != null && r.ingredients.isNotEmpty
        ? List.of(r.ingredients)
        : [const IngredientModel(id: 'ing_1', amount: 200, unit: 'g', name: '')];
    _stepCtrls = r != null && r.steps.isNotEmpty
        ? r.steps.map((s) => TextEditingController(text: s)).toList()
        : [TextEditingController()];
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descCtrl.dispose();
    _imageUrlCtrl.dispose();
    _cuisineCtrl.dispose();
    for (final c in _stepCtrls) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final user = ref.read(authStateProvider).valueOrNull;
    if (user == null) return;

    final cleanIngredients = _ingredients.where((i) => i.name.trim().isNotEmpty).toList();
    final cleanSteps = _stepCtrls.map((c) => c.text.trim()).where((s) => s.isNotEmpty).toList();

    if (cleanIngredients.isEmpty || cleanSteps.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Add at least one ingredient and one step.')),
      );
      return;
    }

    setState(() => _saving = true);
    final now = DateTime.now();
    final existing = widget.existingRecipe;
    final id = existing?.id ?? 'rec_${const Uuid().v4().replaceAll('-', '').substring(0, 16)}';

    final model = RecipeModel(
      id: id,
      authorId: user.uid,
      authorName: user.displayName ?? 'Home Cook',
      title: _titleCtrl.text.trim(),
      description: _descCtrl.text.trim(),
      imageUrl: _imageUrlCtrl.text.trim(),
      category: _category,
      cuisine: _cuisineCtrl.text.trim(),
      difficulty: _difficulty,
      prepMinutes: _prepMinutes,
      cookMinutes: _cookMinutes,
      servings: _servings,
      dietaryTags: existing?.dietaryTags ?? const [],
      ingredients: cleanIngredients,
      steps: cleanSteps,
      isPublic: _isPublic,
      version: existing != null ? existing.version + 1 : 1,
      clientUpdatedAt: now.millisecondsSinceEpoch,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    );

    await ref.read(recipeRepositoryProvider).saveRecipe(model, isNew: existing == null);
    ref.read(offlineSyncControllerProvider.notifier).refreshCount();

    if (mounted) {
      setState(() => _saving = false);
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isEdit = widget.existingRecipe != null;

    return Scaffold(
      appBar: AppBar(title: Text(isEdit ? 'Edit Recipe' : 'New Recipe')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            TextFormField(
              controller: _titleCtrl,
              decoration: const InputDecoration(labelText: 'Recipe Title'),
              validator: (v) => (v == null || v.trim().length < 2) ? 'Enter a recipe title' : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _descCtrl,
              maxLines: 3,
              decoration: const InputDecoration(labelText: 'Description'),
              validator: (v) => (v == null || v.trim().length < 5) ? 'Enter a short description' : null,
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _imageUrlCtrl,
              decoration: const InputDecoration(
                labelText: 'Image URL (stored as URL reference)',
                hintText: 'https://...',
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<String>(
                    value: _category,
                    decoration: const InputDecoration(labelText: 'Category'),
                    items: kRecipeCategories
                        .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                        .toList(),
                    onChanged: (v) => setState(() => _category = v ?? kRecipeCategories.first),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: DropdownButtonFormField<String>(
                    value: _difficulty,
                    decoration: const InputDecoration(labelText: 'Difficulty'),
                    items: const ['Easy', 'Medium', 'Challenging']
                        .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                        .toList(),
                    onChanged: (v) => setState(() => _difficulty = v ?? 'Easy'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Publish to Public Discovery'),
              value: _isPublic,
              onChanged: (v) => setState(() => _isPublic = v),
            ),
            const Divider(height: 32),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Ingredients', style: Theme.of(context).textTheme.titleLarge),
                TextButton.icon(
                  onPressed: () => setState(() {
                    _ingredients.add(
                      IngredientModel(
                        id: 'ing_${_ingredients.length + 1}',
                        amount: 1,
                        unit: 'tbsp',
                        name: '',
                      ),
                    );
                  }),
                  icon: const Icon(Icons.add),
                  label: const Text('Add'),
                ),
              ],
            ),
            ..._ingredients.asMap().entries.map((entry) {
              final idx = entry.key;
              final ing = entry.value;
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    SizedBox(
                      width: 68,
                      child: TextFormField(
                        initialValue: ing.amount.toString(),
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Qty'),
                        onChanged: (v) {
                          _ingredients[idx] = IngredientModel(
                            id: ing.id,
                            amount: double.tryParse(v) ?? 1,
                            unit: ing.unit,
                            name: ing.name,
                          );
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    SizedBox(
                      width: 72,
                      child: TextFormField(
                        initialValue: ing.unit,
                        decoration: const InputDecoration(labelText: 'Unit'),
                        onChanged: (v) {
                          _ingredients[idx] = IngredientModel(
                            id: ing.id,
                            amount: ing.amount,
                            unit: v,
                            name: ing.name,
                          );
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextFormField(
                        initialValue: ing.name,
                        decoration: const InputDecoration(labelText: 'Ingredient'),
                        onChanged: (v) {
                          _ingredients[idx] = IngredientModel(
                            id: ing.id,
                            amount: ing.amount,
                            unit: ing.unit,
                            name: v,
                          );
                        },
                      ),
                    ),
                  ],
                ),
              );
            }),
            const Divider(height: 32),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Preparation Steps', style: Theme.of(context).textTheme.titleLarge),
                TextButton.icon(
                  onPressed: () => setState(() => _stepCtrls.add(TextEditingController())),
                  icon: const Icon(Icons.add),
                  label: const Text('Add Step'),
                ),
              ],
            ),
            ..._stepCtrls.asMap().entries.map((entry) {
              final idx = entry.key;
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TextFormField(
                  controller: entry.value,
                  maxLines: 2,
                  decoration: InputDecoration(labelText: 'Step ${idx + 1}'),
                ),
              );
            }),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _saving ? null : _submit,
              child: Text(_saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Publish Recipe')),
            ),
          ],
        ),
      ),
    );
  }
}
