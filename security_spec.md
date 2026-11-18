# Hearth & Herb Security Specification (Phase 0)

## Data Invariants
1. User profiles (`/users/{userId}`) contain PII (`email`) and are strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`). Blanket reads and `list` queries are forbidden.
2. Recipes (`/recipes/{recipeId}`) enforce strict `authorId == request.auth.uid` ownership on create, update, and delete. Private recipes (`isPublic == false`) are readable and listable only by their author.
3. Favorites (`/users/{userId}/favorites/{recipeId}`) and Recent Views (`/users/{userId}/recentViews/{recipeId}`) are owned strictly by `userId` and validate `userId == request.auth.uid`.
4. All document IDs are strictly bounded (`<= 128` chars, `^[a-zA-Z0-9_-]+$`), all strings have explicit `.size()` bounds, all arrays have explicit `.size()` bounds, and all timestamps must equal `request.time`.

## Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Recipe Create**: Creating `/recipes/r1` with `authorId: "victim-uid"` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Recipe Create**: Creating `/recipes/r1` with an extra field `isFeaturedAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejection).
3. **PII Read Leak**: Reading `/users/victim-uid` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
4. **User Directory Scraping**: Listing `/users` -> `PERMISSION_DENIED` (`allow list: if false`).
5. **Private Recipe Scraping**: Listing `/recipes` without filtering `isPublic == true` or `authorId == request.auth.uid` -> `PERMISSION_DENIED`.
6. **Unauthorized Recipe Update**: Updating `/recipes/r1` owned by `"victim-uid"` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Updating `/recipes/r1` to change `authorId` or `createdAt` -> `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating a recipe with a backdated client timestamp `createdAt` != `request.time` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: Creating a recipe with `title` > 120 chars or `imageUrl` > 800 chars -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: Creating `/recipes/invalid id with spaces` -> `PERMISSION_DENIED` (`isValidId` regex check).
11. **Unverified Email Write**: Attempting write with `email_verified: false` -> `PERMISSION_DENIED`.
12. **Cross-User Favorite Injection**: Writing `/users/victim-uid/favorites/r1` while signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
