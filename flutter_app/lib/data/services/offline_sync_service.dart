import 'dart:async';
import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/recipe_model.dart';

class QueuedSyncOp {
  final String opKey;
  final String type; // UPSERT_RECIPE, DELETE_RECIPE, SET_FAVORITE, REMOVE_FAVORITE
  final String targetId;
  final Map<String, dynamic> payload;
  final int queuedAt;

  const QueuedSyncOp({
    required this.opKey,
    required this.type,
    required this.targetId,
    required this.payload,
    required this.queuedAt,
  });

  String encode() => jsonEncode({
        'opKey': opKey,
        'type': type,
        'targetId': targetId,
        'payload': payload,
        'queuedAt': queuedAt,
      });

  factory QueuedSyncOp.decode(String raw) {
    final map = jsonDecode(raw) as Map<String, dynamic>;
    return QueuedSyncOp(
      opKey: map['opKey'] as String,
      type: map['type'] as String,
      targetId: map['targetId'] as String,
      payload: (map['payload'] as Map<String, dynamic>?) ?? <String, dynamic>{},
      queuedAt: (map['queuedAt'] as num).toInt(),
    );
  }
}

class OfflineSyncService {
  static const String queueBoxName = 'offline_sync_queue';
  static const String recentBoxName = 'recent_recipe_views';

  final FirebaseFirestore _db = FirebaseFirestore.instance;
  final FirebaseAuth _auth = FirebaseAuth.instance;

  Box<String> get _queueBox => Hive.box<String>(queueBoxName);
  Box<String> get _recentBox => Hive.box<String>(recentBoxName);

  List<QueuedSyncOp> getPendingOperations() {
    final ops = _queueBox.values.map(QueuedSyncOp.decode).toList();
    ops.sort((a, b) => a.queuedAt.compareTo(b.queuedAt));
    return ops;
  }

  /// Enqueues an offline mutation with deterministic opKey deduplication
  /// so multiple offline edits or favorite toggles never create duplicate writes.
  Future<void> enqueue({
    required String type,
    required String targetId,
    required Map<String, dynamic> payload,
  }) async {
    final opKey = '$type:$targetId';
    if (type == 'DELETE_RECIPE') {
      await _queueBox.delete('UPSERT_RECIPE:$targetId');
    } else if (type == 'UPSERT_RECIPE') {
      await _queueBox.delete('DELETE_RECIPE:$targetId');
    } else if (type == 'SET_FAVORITE') {
      await _queueBox.delete('REMOVE_FAVORITE:$targetId');
    } else if (type == 'REMOVE_FAVORITE') {
      await _queueBox.delete('SET_FAVORITE:$targetId');
    }

    final op = QueuedSyncOp(
      opKey: opKey,
      type: type,
      targetId: targetId,
      payload: payload,
      queuedAt: DateTime.now().millisecondsSinceEpoch,
    );
    await _queueBox.put(opKey, op.encode());
  }

  Future<int> flushQueue() async {
    final user = _auth.currentUser;
    if (user == null) return 0;

    final pending = getPendingOperations();
    var synced = 0;

    for (final op in pending) {
      try {
        await _executeOperation(op, user.uid);
        await _queueBox.delete(op.opKey);
        synced++;
      } catch (_) {
        // Retain in Hive queue for next connectivity event
      }
    }
    return synced;
  }

  Future<void> _executeOperation(QueuedSyncOp op, String uid) async {
    switch (op.type) {
      case 'UPSERT_RECIPE':
        final recipe = RecipeModel.fromMap(op.payload, docId: op.targetId);
        final docRef = _db.collection('recipes').doc(op.targetId);
        final existing = await docRef.get();
        if (existing.exists) {
          final remoteUpdated = (existing.data()?['clientUpdatedAt'] as num?)?.toInt() ?? 0;
          if (remoteUpdated > recipe.clientUpdatedAt) {
            // Remote copy is newer; skip overwriting to prevent conflict loss
            return;
          }
          final remoteVersion = (existing.data()?['version'] as num?)?.toInt() ?? 1;
          await docRef.update(
            recipe.copyWith(version: remoteVersion + 1).toFirestoreUpdateMap(),
          );
        } else {
          await docRef.set(recipe.toFirestoreCreateMap());
        }
        return;

      case 'DELETE_RECIPE':
        await _db.collection('recipes').doc(op.targetId).delete();
        return;

      case 'SET_FAVORITE':
        final favRef = _db.collection('users').doc(uid).collection('favorites').doc(op.targetId);
        final existing = await favRef.get();
        if (existing.exists) {
          await favRef.update({
            ...op.payload,
            'updatedAt': FieldValue.serverTimestamp(),
          });
        } else {
          await favRef.set({
            ...op.payload,
            'createdAt': FieldValue.serverTimestamp(),
            'updatedAt': FieldValue.serverTimestamp(),
          });
        }
        return;

      case 'REMOVE_FAVORITE':
        await _db.collection('users').doc(uid).collection('favorites').doc(op.targetId).delete();
        return;
    }
  }

  Future<void> recordRecentViewLocally(String recipeId) async {
    final ids = getRecentViewIds()..remove(recipeId);
    ids.insert(0, recipeId);
    final trimmed = ids.take(12).toList();
    await _recentBox.put('ids', jsonEncode(trimmed));
  }

  List<String> getRecentViewIds() {
    final raw = _recentBox.get('ids');
    if (raw == null) return [];
    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded.map((e) => e.toString()).toList();
  }
}

final offlineSyncServiceProvider = Provider<OfflineSyncService>((ref) {
  return OfflineSyncService();
});

final connectivityStreamProvider = StreamProvider<bool>((ref) {
  return Connectivity().onConnectivityChanged.map((results) {
    return results.any((r) => r != ConnectivityResult.none);
  });
});

class OfflineSyncController extends Notifier<int> {
  StreamSubscription<List<ConnectivityResult>>? _sub;

  @override
  int build() {
    final service = ref.watch(offlineSyncServiceProvider);
    _sub?.cancel();
    _sub = Connectivity().onConnectivityChanged.listen((results) async {
      final online = results.any((r) => r != ConnectivityResult.none);
      if (online) {
        await service.flushQueue();
        state = service.getPendingOperations().length;
      }
    });
    ref.onDispose(() => _sub?.cancel());
    return service.getPendingOperations().length;
  }

  void refreshCount() {
    state = ref.read(offlineSyncServiceProvider).getPendingOperations().length;
  }
}

final offlineSyncControllerProvider = NotifierProvider<OfflineSyncController, int>(
  OfflineSyncController.new,
);
