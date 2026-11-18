import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../models/user_profile_model.dart';

class AuthRepository {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseFirestore _db = FirebaseFirestore.instance;
  final GoogleSignIn _googleSignIn = GoogleSignIn();

  Stream<User?> authStateChanges() => _auth.authStateChanges();
  User? get currentUser => _auth.currentUser;

  Future<UserCredential> signInWithEmail(String email, String password) async {
    final cred = await _auth.signInWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    if (cred.user != null) {
      await ensureProfileDocument(cred.user!);
    }
    return cred;
  }

  Future<UserCredential> registerWithEmail({
    required String displayName,
    required String email,
    required String password,
  }) async {
    final cred = await _auth.createUserWithEmailAndPassword(
      email: email.trim(),
      password: password,
    );
    if (cred.user != null) {
      await cred.user!.updateDisplayName(displayName.trim());
      await cred.user!.sendEmailVerification();
      await ensureProfileDocument(cred.user!, overrideName: displayName.trim());
    }
    return cred;
  }

  Future<UserCredential?> signInWithGoogle() async {
    final googleUser = await _googleSignIn.signIn();
    if (googleUser == null) return null;

    final googleAuth = await googleUser.authentication;
    final oauthCred = GoogleAuthProvider.credential(
      accessToken: googleAuth.accessToken,
      idToken: googleAuth.idToken,
    );

    final cred = await _auth.signInWithCredential(oauthCred);
    if (cred.user != null) {
      await ensureProfileDocument(cred.user!);
    }
    return cred;
  }

  Future<void> signOut() async {
    await _googleSignIn.signOut();
    await _auth.signOut();
  }

  Future<void> ensureProfileDocument(User user, {String? overrideName}) async {
    final docRef = _db.collection('users').doc(user.uid);
    final existing = await docRef.get();
    if (existing.exists) return;

    await docRef.set({
      'uid': user.uid,
      'displayName': (overrideName ?? user.displayName ?? 'Home Cook').trim(),
      'email': user.email ?? '',
      'photoUrl': user.photoURL ?? '',
      'bio': 'Seasonal home cook collecting favorite dishes.',
      'dietaryPreferences': <String>[],
      'offlineAutoCache': true,
      'measurementUnit': 'metric',
      'createdAt': FieldValue.serverTimestamp(),
      'updatedAt': FieldValue.serverTimestamp(),
    });
  }

  Stream<UserProfileModel?> watchProfile(String uid) {
    return _db.collection('users').doc(uid).snapshots().map((snap) {
      if (!snap.exists) return null;
      return UserProfileModel.fromFirestore(snap);
    });
  }

  Future<void> updateProfile(UserProfileModel profile) async {
    await _db.collection('users').doc(profile.uid).update(profile.toUpdateMap());
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) => AuthRepository());

final authStateProvider = StreamProvider<User?>((ref) {
  return ref.watch(authRepositoryProvider).authStateChanges();
});

final userProfileProvider = StreamProvider<UserProfileModel?>((ref) {
  final user = ref.watch(authStateProvider).valueOrNull;
  if (user == null) return Stream.value(null);
  return ref.watch(authRepositoryProvider).watchProfile(user.uid);
});
