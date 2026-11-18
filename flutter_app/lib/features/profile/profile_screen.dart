import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../data/repositories/auth_repository.dart';
import '../../data/repositories/recipe_repository.dart';
import '../../data/services/offline_sync_service.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authStateProvider).valueOrNull;
    final profile = ref.watch(userProfileProvider).valueOrNull;
    final pendingOps = ref.watch(offlineSyncControllerProvider);

    if (user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Profile & Settings')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Sign in to sync your kitchen', style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: 10),
                Text(
                  'Keep your recipes, dietary settings, and offline favorites backed up to Firebase.',
                  style: Theme.of(context).textTheme.bodyMedium,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                FilledButton(
                  onPressed: () => context.push('/auth'),
                  child: const Text('Sign In / Register'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Profile & Settings')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 26,
                    child: Text(
                      (profile?.displayName ?? user.email ?? 'H').substring(0, 1).toUpperCase(),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          profile?.displayName ?? user.displayName ?? 'Home Cook',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        Text(
                          profile?.email ?? user.email ?? '',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (profile != null) ...[
            SwitchListTile(
              title: const Text('Auto-cache favorites for offline'),
              subtitle: const Text('Download recipe photos to disk when favorited'),
              value: profile.offlineAutoCache,
              onChanged: (val) async {
                await ref.read(authRepositoryProvider).updateProfile(
                      profile.copyWith(offlineAutoCache: val),
                    );
              },
            ),
            ListTile(
              title: const Text('Measurement Units'),
              subtitle: Text(profile.measurementUnit == 'metric' ? 'Metric (g, ml, °C)' : 'Imperial (oz, cups, °F)'),
              trailing: SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'metric', label: Text('Metric')),
                  ButtonSegment(value: 'imperial', label: Text('Imperial')),
                ],
                selected: {profile.measurementUnit},
                onSelectionChanged: (sel) async {
                  await ref.read(authRepositoryProvider).updateProfile(
                        profile.copyWith(measurementUnit: sel.first),
                      );
                },
              ),
            ),
          ],
          ListTile(
            leading: const Icon(Icons.cloud_sync_outlined),
            title: const Text('Pending Offline Sync Queue'),
            subtitle: Text('$pendingOps operation(s) awaiting sync'),
            trailing: TextButton(
              onPressed: () async {
                final synced = await ref.read(offlineSyncServiceProvider).flushQueue();
                ref.read(offlineSyncControllerProvider.notifier).refreshCount();
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Synchronized $synced queued change(s).')),
                  );
                }
              },
              child: const Text('Sync Now'),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.download_for_offline_outlined),
            title: const Text('Pre-cache All Public Recipes'),
            onTap: () async {
              final recipes = ref.read(publicRecipesProvider).valueOrNull ?? const [];
              await ref.read(recipeRepositoryProvider).preCacheRecipeImages(recipes);
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Recipe images cached locally.')),
                );
              }
            },
          ),
          const Divider(height: 32),
          OutlinedButton.icon(
            onPressed: () async {
              await ref.read(authRepositoryProvider).signOut();
            },
            icon: const Icon(Icons.logout),
            label: const Text('Sign Out'),
          ),
        ],
      ),
    );
  }
}
