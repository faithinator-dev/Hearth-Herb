# Hearth & Herb — Flutter Recipe Application

A complete, production-ready, offline-first Flutter recipe app backed by Firebase Authentication and Cloud Firestore.

## Key Architectural & Data-Model Decisions

1. **Feature-First + Repository Pattern (`lib/features/*`, `lib/data/*`)**
   - UI widgets remain declarative and thin, consuming `flutter_riverpod` providers (`StreamProvider`, `NotifierProvider`, `StateProvider`).
   - `RecipeRepository` and `AuthRepository` encapsulate all Firestore queries, local Hive caching, and error mapping.

2. **Firestore Data Model (Aligned with `/firebase-blueprint.json`)**
   - `/users/{userId}`: Private user profile, measurement preference (`metric`/`imperial`), dietary preferences, and `offlineAutoCache` setting.
   - `/recipes/{recipeId}`: Recipes store **image URLs** (`imageUrl`) rather than binary blobs in Firebase Storage—reducing payload size, eliminating storage upload latency, and enabling seamless HTTP disk caching via `cached_network_image`.
   - `/users/{userId}/favorites/{recipeId}`: Stores `savedOffline` flag alongside lightweight snapshot fields (`titleSnapshot`, `imageUrlSnapshot`, `categorySnapshot`, `totalMinutesSnapshot`) for instant offline rendering.
   - `/users/{userId}/recentViews/{recipeId}`: Tracks recently opened recipes per user.

3. **Offline Support & Conflict-Safe Sync (`OfflineSyncService`)**
   - **Firestore Native Persistence**: Configured with `Settings(persistenceEnabled: true, cacheSizeBytes: Settings.CACHE_SIZE_UNLIMITED)`.
   - **Explicit Hive Write Queue**: Mutations (`upsertRecipe`, `deleteRecipe`, `setFavorite`, `removeFavorite`, `updateProfile`) are additionally tracked in a deduplicated Hive queue keyed by `opKey` (e.g., `UPSERT_RECIPE:<id>`). Rapid offline edits or favorite toggles overwrite/cancel prior pending operations for the same target ID to prevent duplicate writes.
   - **Optimistic Concurrency Guard**: Each recipe carries `version` (monotonically incremented) and `clientUpdatedAt` (epoch ms). On reconnect, `RecipeRepository` compares `clientUpdatedAt` against the server copy so stale offline edits never overwrite newer remote changes.
   - **Image Caching**: `DefaultCacheManager().downloadFile(url)` pre-fetches favorited recipe photography onto device disk storage for zero-network cooking.

## Setup Instructions & External Firebase Steps

1. **Install Flutter & Dependencies**
   ```bash
   cd flutter_app
   flutter pub get
   ```

2. **Configure Firebase with FlutterFire CLI**
   ```bash
   dart pub global activate flutterfire_cli
   flutterfire configure --project=verdant-invention-l3kqt
   ```
   This generates `lib/firebase_options.dart` and registers Android/iOS/Web apps in your Firebase project. Then uncomment `options: DefaultFirebaseOptions.currentPlatform` in `lib/main.dart`.

3. **Firebase Console Configuration (Manual Steps)**
   - **Authentication → Sign-in method**: Enable **Email/Password** and **Google** providers.
   - **Android (`android/app/build.gradle`)**: Set `minSdkVersion 23` and add SHA-1 / SHA-256 certificates in Firebase Project Settings → Your Apps → Android app (required for Google Sign-In).
   - **iOS (`ios/Runner/Info.plist`)**: Add `CFBundleURLTypes` with your `REVERSED_CLIENT_ID` from `GoogleService-Info.plist` for Google Sign-In, plus `NSAppTransportSecurity` if loading non-HTTPS image URLs.
   - **Firestore Database**: Deploy `/firestore.rules` from the repository root (`firebase deploy --only firestore:rules`), and create composite indexes if prompted by Firestore logs for `recipes` (`isPublic` + `updatedAt`).

4. **Required Permissions**
   - **Android (`android/app/src/main/AndroidManifest.xml`)**:
     ```xml
     <uses-permission android:name="android.permission.INTERNET" />
     <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
     ```
   - **iOS**: No special camera/storage permissions are required since images are referenced by URL.

5. **Run the App**
   ```bash
   flutter run
   ```
