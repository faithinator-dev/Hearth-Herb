import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

class ResilientRecipeImage extends StatelessWidget {
  final String imageUrl;
  final double? height;
  final double? width;
  final BoxFit fit;

  const ResilientRecipeImage({
    super.key,
    required this.imageUrl,
    this.height,
    this.width,
    this.fit = BoxFit.cover,
  });

  @override
  Widget build(BuildContext context) {
    if (imageUrl.isEmpty) {
      return _FallbackPlaceholder(height: height, width: width);
    }

    return CachedNetworkImage(
      imageUrl: imageUrl,
      height: height,
      width: width,
      fit: fit,
      placeholder: (context, url) => Container(
        height: height,
        width: width,
        color: AppTheme.surfaceMuted,
        child: const Center(
          child: SizedBox(
            width: 22,
            height: 22,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        ),
      ),
      errorWidget: (context, url, error) => _FallbackPlaceholder(height: height, width: width),
    );
  }
}

class _FallbackPlaceholder extends StatelessWidget {
  final double? height;
  final double? width;

  const _FallbackPlaceholder({this.height, this.width});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      width: width,
      color: AppTheme.surfaceMuted,
      child: const Center(
        child: Icon(Icons.restaurant_menu, size: 32, color: AppTheme.mutedInk),
      ),
    );
  }
}

class OfflineStatusBanner extends StatelessWidget {
  final int pendingCount;
  final VoidCallback? onRetrySync;

  const OfflineStatusBanner({
    super.key,
    required this.pendingCount,
    this.onRetrySync,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      color: AppTheme.warningBg,
      child: Row(
        children: [
          const Icon(Icons.cloud_off, size: 18, color: AppTheme.warning),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              pendingCount > 0
                  ? 'Offline mode active · $pendingCount change(s) queued for automatic sync.'
                  : 'Offline mode active · Showing cached recipes.',
              style: const TextStyle(fontSize: 12, color: AppTheme.warning, fontWeight: FontWeight.w500),
            ),
          ),
          if (onRetrySync != null && pendingCount > 0)
            TextButton(
              onPressed: onRetrySync,
              child: const Text('Sync', style: TextStyle(fontSize: 12)),
            ),
        ],
      ),
    );
  }
}

class EmptyStateView extends StatelessWidget {
  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  const EmptyStateView({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: AppTheme.accentSoft,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(icon, color: AppTheme.accent, size: 28),
            ),
            const SizedBox(height: 16),
            Text(title, style: Theme.of(context).textTheme.titleLarge, textAlign: TextAlign.center),
            const SizedBox(height: 8),
            Text(message, style: Theme.of(context).textTheme.bodyMedium, textAlign: TextAlign.center),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 20),
              FilledButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

class ErrorStateView extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const ErrorStateView({super.key, required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return EmptyStateView(
      icon: Icons.error_outline,
      title: 'Unable to load recipes',
      message: message,
      actionLabel: 'Retry',
      onAction: onRetry,
    );
  }
}
