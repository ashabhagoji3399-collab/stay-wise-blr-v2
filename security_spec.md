# StayWise BLR Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner & Admin Separation**: Only authenticated users with verified emails may submit PG listings (`ownerId == request.auth.uid`), and non-admin submissions are restricted to unverified statuses (`pending` or `public`). Only an Admin (`ashabhagoji3399@gmail.com` with verified email or `/admins/{uid}`) may set `status` to `'approved'` (`Verified by Stay Wise BLR`), `'rejected'`, or `'unpublished'`.
2. **Public Discovery Isolation**: Public/unauthenticated queries can read or list published documents in `/properties` (`status in ['approved', 'public', 'pending']`), while `'rejected'` and `'unpublished'` listings are strictly hidden and visible only to the submitting owner and admins.
3. **PII Isolation**: `/users/{userId}` and `/enquiries/{enquiryId}` contain phone numbers and email addresses. Reads are strictly restricted to the owning user (`uid`), listing `ownerId`, submitting `tenantId`, or an admin.
4. **Immutable Ownership & Timestamps**: `ownerId`, `tenantId`, `propertyId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal Enquiry State**: Once an enquiry `status` reaches `'Closed'`, non-admin updates are blocked.
6. **Privilege Escalation Prevention**: Users can never assign themselves `'admin'` in `/users/{userId}.role` (only `'tenant'` or `'owner'`).

## 2. The "Dirty Dozen" Attack Payloads (Must Return `PERMISSION_DENIED`)
1. **Self-Approval on Create**: Owner submits `/properties/p1` with `status: "approved"`.
2. **Owner Spoofing**: Attacker submits `/properties/p2` with `ownerId: "victim-uid"`.
3. **Ghost Field Injection**: Owner submits `/properties/p3` with extra `"isVerified": true` field.
4. **Hidden Listing Scraping**: Unauthenticated user calls `list` on `/properties` without filtering out `'rejected'` and `'unpublished'` documents.
5. **ID Poisoning**: Attacker creates `/properties/<1500-char-id>` or invalid chars (`../admin`).
6. **Owner Approving Own Listing on Update**: Owner updates `/properties/p1` changing `status` from `"pending"` to `"approved"`.
7. **Admin Role Escalation in User Profile**: User creates `/users/u1` with `role: "admin"`.
8. **PII Profile Snooping**: User A reads `/users/userB`.
9. **Timestamp Forgery**: Owner creates `/properties/p4` with backdated `createdAt` instead of `serverTimestamp()`.
10. **Enquiry on Rejected/Unpublished Listing**: Tenant submits `/enquiries/e1` targeting a `rejected` or `unpublished` property.
11. **Enquiry Spoofing Owner**: Tenant submits `/enquiries/e2` where `ownerId` does not match the target property's `ownerId`.
12. **Closed Enquiry Mutation**: Owner attempts to modify an enquiry after `status == "Closed"`.
