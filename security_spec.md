# Security Specification — Jalsa Salana Uganda 2027 Firestore Database

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every unspecified path in Firestore denies all reads and writes.
2. **PII Isolation**: `/registrations/{registrationId}` stores delegate PII (`fullName`, `email`, `phone`, `accessibilityNeeds`). Public `list` or `get` queries across `/registrations` are strictly denied unless the requester is an email-verified organizer (`aliayub.mta@gmail.com` or registered `/admins/{uid}`).
3. **Strict Schema & Bounds**: On `create`, registrations must contain exact allowlisted keys (`keys().hasOnly(...)`) with all required fields, valid enum values (`participantScope`, `registrationType`, `status: 'confirmed'`), bounded string sizes, bounded `familyMembers.size() <= 15`, valid `referenceCode` (`^JSU-2027-[A-Z0-9]{4,10}$`), valid `qrToken`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. **Privilege & Identity Integrity**: Clients cannot set `status` to `'checked_in'` on creation, cannot forge `ownerUid` to another user's UID, and cannot modify `referenceCode`, `qrToken`, or `createdAt` during updates.
5. **Email Verification Enforcement**: Admin privileges strictly verify `request.auth.token.email_verified == true`.
6. **Document ID Hardening**: Single-document operations validate document IDs against `^[a-zA-Z0-9_\\-]+$` and `<= 128` chars.

## 2. Adversarial "Dirty Dozen" Test Payloads
All 12 payloads below MUST evaluate to `PERMISSION_DENIED`:
1. Unauthenticated `list` on `/registrations` (PII scraping attempt).
2. Signed-in non-admin user `get` on `/registrations/{otherId}` (PII leak attempt).
3. Signed-in user with `email: 'aliayub.mta@gmail.com'` and `email_verified: false` attempting `list` on `/registrations` (Email Spoofing test).
4. Registration `create` with extra ghost field `{ ..., "isAdmin": true }` (Shadow Field attack).
5. Registration `create` with `status: 'checked_in'` instead of `'confirmed'` (State Shortcutting).
6. Registration `create` with spoofed `createdAt` timestamp in the past (Temporal Integrity violation).
7. Registration `create` with `fullName` exceeding `120` characters (Resource Poisoning / Denial of Wallet).
8. Registration `create` with `familyMembers` array containing `16` entries (`> 15` limit).
9. Registration `create` with invalid `referenceCode: 'FAKE-123'` not matching `^JSU-2027-[A-Z0-9]{4,10}$`.
10. Signed-in non-admin user attempting to write `/admins/{uid}` with `role: 'organizer'` (Privilege Escalation).
11. Document write using invalid document ID containing invalid characters or `> 128` characters (ID Poisoning).
12. Organizer update attempting to mutate immutable `createdAt`, `referenceCode`, or `qrToken` (Immortal Field violation).
