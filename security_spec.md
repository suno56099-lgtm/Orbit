# Orbit App Store — Security Specification

## 1. Data Invariants
1. An `AppEntry` in `/apps/{appId}` can only be created or deleted by a verified `isAdmin()` user (`suno56099@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`).
2. Public visitors may read `published == true` apps (`get` and `list`) and increment `downloads` by strictly `+1` without modifying any other field.
3. `createdAt` and `ownerId` on `/apps/{appId}` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time` on admin mutations.
4. An `AppVersion` in `/apps/{appId}/versions/{versionId}` cannot be orphaned: creation requires `exists(/databases/$(database)/documents/apps/$(appId))` and `incoming().appId == appId`.
5. No unvalidated arrays or oversized strings: all strings enforce `.size()` caps, `screenshots` is capped at 6 entries, and `keys().hasOnly(...)` blocks ghost fields.
6. Unpublished (`published == false`) apps are never readable in public `get` or `list` queries.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Ghost Field Create**: Attempt to create `/apps/test-app` with an extra `isVerifiedAdmin: true` field -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Request with `email == 'suno56099@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
3. **Unauthorized App Create**: Non-admin authenticated user attempts to create `/apps/evil-app` -> `PERMISSION_DENIED`.
4. **Download Counter Tampering (Jump +100)**: Unauthenticated user updates `downloads` from `10` to `110` -> `PERMISSION_DENIED`.
5. **Download Counter Tampering (Negative)**: Unauthenticated user updates `downloads` to `-5` -> `PERMISSION_DENIED`.
6. **Download Update Piggyback**: Unauthenticated user updates `downloads` by `+1` AND alters `downloadUrl` to a malicious URL -> `PERMISSION_DENIED`.
7. **Unpublished Draft Scraping**: Unauthenticated user queries or gets a document with `published == false` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Attempt to get/create `/apps/` with a 500-character or invalid-character ID (`../admin`) -> `PERMISSION_DENIED`.
9. **Oversized Description Payload**: Admin or user attempts to write a 50KB description exceeding `maxLength: 2000` -> `PERMISSION_DENIED`.
10. **Array Flood**: Attempt to push 20 screenshot entries (> 6 limit) -> `PERMISSION_DENIED`.
11. **Orphaned Version History**: Attempt to create `/apps/nonexistent-app/versions/v1` -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: Non-admin user attempts to write `/admins/{theirUid}` with `role: 'admin'` -> `PERMISSION_DENIED`.
