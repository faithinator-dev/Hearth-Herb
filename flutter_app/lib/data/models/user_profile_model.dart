import 'package:cloud_firestore/cloud_firestore.dart';

class UserProfileModel {
  final String uid;
  final String displayName;
  final String email;
  final String photoUrl;
  final String bio;
  final List<String> dietaryPreferences;
  final bool offlineAutoCache;
  final String measurementUnit;

  const UserProfileModel({
    required this.uid,
    required this.displayName,
    required this.email,
    required this.photoUrl,
    required this.bio,
    required this.dietaryPreferences,
    required this.offlineAutoCache,
    required this.measurementUnit,
  });

  UserProfileModel copyWith({
    String? displayName,
    String? photoUrl,
    String? bio,
    List<String>? dietaryPreferences,
    bool? offlineAutoCache,
    String? measurementUnit,
  }) {
    return UserProfileModel(
      uid: uid,
      displayName: displayName ?? this.displayName,
      email: email,
      photoUrl: photoUrl ?? this.photoUrl,
      bio: bio ?? this.bio,
      dietaryPreferences: dietaryPreferences ?? this.dietaryPreferences,
      offlineAutoCache: offlineAutoCache ?? this.offlineAutoCache,
      measurementUnit: measurementUnit ?? this.measurementUnit,
    );
  }

  factory UserProfileModel.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    final rawPrefs = (data['dietaryPreferences'] as List<dynamic>?) ?? [];
    return UserProfileModel(
      uid: (data['uid'] as String?) ?? doc.id,
      displayName: (data['displayName'] as String?) ?? 'Home Cook',
      email: (data['email'] as String?) ?? '',
      photoUrl: (data['photoUrl'] as String?) ?? '',
      bio: (data['bio'] as String?) ?? '',
      dietaryPreferences: rawPrefs.map((e) => e.toString()).toList(),
      offlineAutoCache: (data['offlineAutoCache'] as bool?) ?? true,
      measurementUnit: (data['measurementUnit'] as String?) == 'imperial' ? 'imperial' : 'metric',
    );
  }

  Map<String, dynamic> toUpdateMap() => {
        'displayName': displayName,
        'photoUrl': photoUrl,
        'bio': bio,
        'dietaryPreferences': dietaryPreferences.take(8).toList(),
        'offlineAutoCache': offlineAutoCache,
        'measurementUnit': measurementUnit,
        'updatedAt': FieldValue.serverTimestamp(),
      };
}
