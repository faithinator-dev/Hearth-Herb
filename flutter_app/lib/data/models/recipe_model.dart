import 'package:cloud_firestore/cloud_firestore.dart';

const List<String> kRecipeCategories = [
  'Breakfast',
  'Mains',
  'Pasta & Grains',
  'Salads',
  'Desserts',
  'Quick 20-Min',
  'Plant-Based',
  'Baking',
];

const List<String> kDietaryOptions = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'High-Protein',
  'Low-Carb',
  'Nut-Free',
];

class IngredientModel {
  final String id;
  final double amount;
  final String unit;
  final String name;

  const IngredientModel({
    required this.id,
    required this.amount,
    required this.unit,
    required this.name,
  });

  factory IngredientModel.fromMap(Map<String, dynamic> map) {
    return IngredientModel(
      id: (map['id'] as String?) ?? '',
      amount: (map['amount'] as num?)?.toDouble() ?? 1.0,
      unit: (map['unit'] as String?) ?? '',
      name: (map['name'] as String?) ?? '',
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'amount': amount,
        'unit': unit,
        'name': name,
      };
}

class RecipeModel {
  final String id;
  final String authorId;
  final String authorName;
  final String title;
  final String description;
  final String imageUrl;
  final String category;
  final String cuisine;
  final String difficulty;
  final int prepMinutes;
  final int cookMinutes;
  final int servings;
  final List<String> dietaryTags;
  final List<IngredientModel> ingredients;
  final List<String> steps;
  final bool isPublic;
  final int version;
  final int clientUpdatedAt;
  final DateTime createdAt;
  final DateTime updatedAt;
  final bool hasPendingWrites;

  const RecipeModel({
    required this.id,
    required this.authorId,
    required this.authorName,
    required this.title,
    required this.description,
    required this.imageUrl,
    required this.category,
    required this.cuisine,
    required this.difficulty,
    required this.prepMinutes,
    required this.cookMinutes,
    required this.servings,
    required this.dietaryTags,
    required this.ingredients,
    required this.steps,
    required this.isPublic,
    required this.version,
    required this.clientUpdatedAt,
    required this.createdAt,
    required this.updatedAt,
    this.hasPendingWrites = false,
  });

  int get totalMinutes => prepMinutes + cookMinutes;

  RecipeModel copyWith({
    String? title,
    String? description,
    String? imageUrl,
    String? category,
    String? cuisine,
    String? difficulty,
    int? prepMinutes,
    int? cookMinutes,
    int? servings,
    List<String>? dietaryTags,
    List<IngredientModel>? ingredients,
    List<String>? steps,
    bool? isPublic,
    int? version,
    int? clientUpdatedAt,
    DateTime? updatedAt,
    bool? hasPendingWrites,
  }) {
    return RecipeModel(
      id: id,
      authorId: authorId,
      authorName: authorName,
      title: title ?? this.title,
      description: description ?? this.description,
      imageUrl: imageUrl ?? this.imageUrl,
      category: category ?? this.category,
      cuisine: cuisine ?? this.cuisine,
      difficulty: difficulty ?? this.difficulty,
      prepMinutes: prepMinutes ?? this.prepMinutes,
      cookMinutes: cookMinutes ?? this.cookMinutes,
      servings: servings ?? this.servings,
      dietaryTags: dietaryTags ?? this.dietaryTags,
      ingredients: ingredients ?? this.ingredients,
      steps: steps ?? this.steps,
      isPublic: isPublic ?? this.isPublic,
      version: version ?? this.version,
      clientUpdatedAt: clientUpdatedAt ?? this.clientUpdatedAt,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      hasPendingWrites: hasPendingWrites ?? this.hasPendingWrites,
    );
  }

  factory RecipeModel.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    return RecipeModel.fromMap(
      data,
      docId: doc.id,
      hasPendingWrites: doc.metadata.hasPendingWrites,
    );
  }

  factory RecipeModel.fromMap(
    Map<String, dynamic> data, {
    String? docId,
    bool hasPendingWrites = false,
  }) {
    DateTime parseDate(dynamic v) {
      if (v is Timestamp) return v.toDate();
      if (v is int) return DateTime.fromMillisecondsSinceEpoch(v);
      return DateTime.now();
    }

    final rawIng = (data['ingredients'] as List<dynamic>?) ?? [];
    final rawSteps = (data['steps'] as List<dynamic>?) ?? [];
    final rawTags = (data['dietaryTags'] as List<dynamic>?) ?? [];

    return RecipeModel(
      id: (data['id'] as String?) ?? docId ?? '',
      authorId: (data['authorId'] as String?) ?? '',
      authorName: (data['authorName'] as String?) ?? 'Chef',
      title: (data['title'] as String?) ?? '',
      description: (data['description'] as String?) ?? '',
      imageUrl: (data['imageUrl'] as String?) ?? '',
      category: (data['category'] as String?) ?? 'Mains',
      cuisine: (data['cuisine'] as String?) ?? 'Contemporary',
      difficulty: (data['difficulty'] as String?) ?? 'Easy',
      prepMinutes: (data['prepMinutes'] as num?)?.toInt() ?? 0,
      cookMinutes: (data['cookMinutes'] as num?)?.toInt() ?? 0,
      servings: (data['servings'] as num?)?.toInt() ?? 2,
      dietaryTags: rawTags.map((e) => e.toString()).toList(),
      ingredients: rawIng
          .whereType<Map<String, dynamic>>()
          .map(IngredientModel.fromMap)
          .toList(),
      steps: rawSteps.map((e) => e.toString()).toList(),
      isPublic: (data['isPublic'] as bool?) ?? true,
      version: (data['version'] as num?)?.toInt() ?? 1,
      clientUpdatedAt: (data['clientUpdatedAt'] as num?)?.toInt() ?? 0,
      createdAt: parseDate(data['createdAt']),
      updatedAt: parseDate(data['updatedAt']),
      hasPendingWrites: hasPendingWrites,
    );
  }

  Map<String, dynamic> toFirestoreCreateMap() => {
        'id': id,
        'authorId': authorId,
        'authorName': authorName,
        'title': title,
        'description': description,
        'imageUrl': imageUrl,
        'category': category,
        'cuisine': cuisine,
        'difficulty': difficulty,
        'prepMinutes': prepMinutes,
        'cookMinutes': cookMinutes,
        'servings': servings,
        'dietaryTags': dietaryTags.take(8).toList(),
        'ingredients': ingredients.take(50).map((e) => e.toMap()).toList(),
        'steps': steps.take(40).toList(),
        'isPublic': isPublic,
        'version': version,
        'clientUpdatedAt': clientUpdatedAt,
        'createdAt': FieldValue.serverTimestamp(),
        'updatedAt': FieldValue.serverTimestamp(),
      };

  Map<String, dynamic> toFirestoreUpdateMap() => {
        'authorName': authorName,
        'title': title,
        'description': description,
        'imageUrl': imageUrl,
        'category': category,
        'cuisine': cuisine,
        'difficulty': difficulty,
        'prepMinutes': prepMinutes,
        'cookMinutes': cookMinutes,
        'servings': servings,
        'dietaryTags': dietaryTags.take(8).toList(),
        'ingredients': ingredients.take(50).map((e) => e.toMap()).toList(),
        'steps': steps.take(40).toList(),
        'isPublic': isPublic,
        'version': version,
        'clientUpdatedAt': clientUpdatedAt,
        'updatedAt': FieldValue.serverTimestamp(),
      };

  Map<String, dynamic> toJsonMap() => {
        'id': id,
        'authorId': authorId,
        'authorName': authorName,
        'title': title,
        'description': description,
        'imageUrl': imageUrl,
        'category': category,
        'cuisine': cuisine,
        'difficulty': difficulty,
        'prepMinutes': prepMinutes,
        'cookMinutes': cookMinutes,
        'servings': servings,
        'dietaryTags': dietaryTags,
        'ingredients': ingredients.map((e) => e.toMap()).toList(),
        'steps': steps,
        'isPublic': isPublic,
        'version': version,
        'clientUpdatedAt': clientUpdatedAt,
        'createdAt': createdAt.millisecondsSinceEpoch,
        'updatedAt': updatedAt.millisecondsSinceEpoch,
      };
}

class FavoriteEntryModel {
  final String recipeId;
  final String userId;
  final bool savedOffline;
  final String titleSnapshot;
  final String imageUrlSnapshot;
  final String categorySnapshot;
  final int totalMinutesSnapshot;

  const FavoriteEntryModel({
    required this.recipeId,
    required this.userId,
    required this.savedOffline,
    required this.titleSnapshot,
    required this.imageUrlSnapshot,
    required this.categorySnapshot,
    required this.totalMinutesSnapshot,
  });

  factory FavoriteEntryModel.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    return FavoriteEntryModel(
      recipeId: (data['recipeId'] as String?) ?? doc.id,
      userId: (data['userId'] as String?) ?? '',
      savedOffline: (data['savedOffline'] as bool?) ?? false,
      titleSnapshot: (data['titleSnapshot'] as String?) ?? '',
      imageUrlSnapshot: (data['imageUrlSnapshot'] as String?) ?? '',
      categorySnapshot: (data['categorySnapshot'] as String?) ?? 'Mains',
      totalMinutesSnapshot: (data['totalMinutesSnapshot'] as num?)?.toInt() ?? 0,
    );
  }
}
