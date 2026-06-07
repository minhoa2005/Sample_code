# Campus Local Guide — Implementation Plan

> **Tech Stack:** React Native (Mobile) · Next.js (Admin Web + Vendor Portal) · NestJS (Backend API) · MongoDB (Database)
> **External Services:** Goong Maps API · Email Service (Nodemailer/SendGrid) · Supabase Storage (images)
> **Architecture:** Monorepo with 3 apps + 1 shared library

---

## Project Structure

```
campus-local-guide/
├── apps/
│   ├── mobile/              # React Native (Expo)
│   ├── admin-web/           # Next.js — Admin dashboard
│   ├── vendor-portal/       # Next.js — Vendor dashboard
│   └── api/                 # NestJS — Backend API
├── libs/
│   └── shared/              # Shared types, DTOs, constants, utils
├── docker-compose.yml       # MongoDB, Redis, MinIO (dev)
├── apps/api/src/jobs/       # Bull queue workers (access-request timeout, etc.)
├── turbo.json               # Turborepo config
└── package.json             # Root workspace
```

---

## Phase 0 — Project Setup & Infrastructure (Foundation)

### Task 0.1: Initialize Monorepo
- **Description:** Set up Turborepo (or Nx) monorepo with 4 apps + 1 shared lib.
- **Deliverables:**
  - Root `package.json` with workspaces
  - `turbo.json` with pipeline config
  - Shared `tsconfig.json` base
  - ESLint + Prettier config at root
- **Dependencies:** None

### Task 0.2: Docker & Local Dev Environment
- **Description:** Docker Compose for MongoDB, Redis (caching/sessions), MinIO (local S3-compatible storage).
- **Deliverables:**
  - `docker-compose.yml` with MongoDB 7, Redis 7, MinIO
  - MongoDB replica set (for transactions)
  - Seed script for initial data (categories, tags, admin account)
  - `.env.example` with all required env vars
- **Dependencies:** None

### Task 0.3: Shared Library (`libs/shared`)
- **Description:** Extract shared code used across all apps.
- **Deliverables:**
  - TypeScript interfaces/types for all domain objects
  - Shared DTOs (request/response)
  - Constants (status enums, role enums, trust thresholds, rate limits)
  - Validation schemas (Zod)
  - Utility functions (distance calculation, string similarity for dedup)
- **Dependencies:** None

---

## Phase 1 — Backend Core (NestJS API)

### Task 1.1: NestJS Project Scaffold
- **Description:** Initialize NestJS app with core modules.
- **Deliverables:**
  - NestJS project in `apps/api`
  - Config module (env-based)
  - MongoDB connection via Mongoose
  - Global validation pipe (class-validator + class-transformer)
  - Global exception filter
  - Swagger/OpenAPI setup at `/docs`
  - CORS configuration for admin/vendor web apps
- **Dependencies:** Task 0.1, 0.2

### Task 1.2: Auth Module (UC01–UC04)
- **Description:** Full authentication system.
- **Deliverables:**
  - `User` schema (Mongoose): email, password (bcrypt), role, name, avatar, phone, phone_verified, trust_score, trust_level, status, login_attempts, lock_until
  - Register endpoint (email/password/role) with BR-01, BR-04
  - Vendor phone OTP flow (send OTP via SMS service, verify OTP) with BR-02, BR-03
  - Login endpoint with JWT (access + refresh tokens) with BR-05, BR-06
  - Logout (invalidate refresh token)
  - Forgot/reset password flow (email link) with BR-07, BR-08
  - Profile management (GET/PUT) with BR-09, BR-10
  - Avatar upload → Supabase Storage
  - Auth guards: JwtAuthGuard, RolesGuard
  - Decorators: `@CurrentUser()`, `@Roles()`
- **Endpoints:**
  ```
  POST   /auth/register
  POST   /auth/login
  POST   /auth/logout
  POST   /auth/refresh
  POST   /auth/forgot-password
  POST   /auth/reset-password
  POST   /auth/verify-otp
  POST   /auth/send-otp
  GET    /auth/profile
  PUT    /auth/profile
  ```
- **Dependencies:** Task 1.1

### Task 1.3: Location Module (UC05–UC07, UC14, UC15, UC21)
- **Description:** Core location/place CRUD with full state machine.
- **Deliverables:**
  - `Location` schema: name, description, coordinates (GeoJSON Point), address, images[], source, owner_id, status, view_count, potential_duplicate, created_at, approved_at
  - `Category` / `SubCategory` / `Tag` schemas with visibility flags
  - Geo-spatial queries (MongoDB 2dsphere index) for proximity search
  - Viewport-based loading with clustering support (BR-41)
  - Duplicate detection mechanism (M1): fuzzy string match (string-similarity) + Haversine distance < 50m (BR-13)
  - Duplicate flag on Location: `is_duplicate`, `duplicate_of` (ref to original location)
  - "Hidden as duplicate" locations excluded from search/maps (like Google)
  - Same-address detection: index on normalized address for conflict checking
  - Block creating new location if name+address nearly match existing (suggest edit/claim instead)
  - Location state machine: SUBMITTED → PUBLISHED / REJECTED / HIDDEN / PENDING_RE_APPROVAL / DELETED
  - Ownership logic: community-owned → claimed → released / revoked
  - View count with dedup (BR-12): track per-user views in short window
  - Geofence validation: only accept locations within Hoa Lac radius (BR-40)
- **Endpoints:**
  ```
  GET    /locations              (public, filter by category/tag/keyword/viewport)
  GET    /locations/:id          (detail + increment view)
  POST   /locations              (submit new — UC07/UC14)
  PUT    /locations/:id          (edit — UC15, admin UC21)
  PATCH  /locations/:id/status   (admin: approve/reject/hide/restore/delete)
  GET    /locations/trending     (UC12)
  GET    /categories             (public)
  GET    /tags                   (public)
  ```
- **Dependencies:** Task 1.2

### Task 1.4: Review Module (UC10, UC17)
- **Description:** Reviews and vendor replies.
- **Deliverables:**
  - `Review` schema: rating (1-5), content, images[], user_id, location_id, status (PUBLISHED/DELETED/REMOVED_BY_ADMIN)
  - `Reply` schema: content, vendor_id, review_id (1 reply per review — BR-38)
  - 1 review per user per location (BR-17)
  - Vendor cannot review own location (BR-18)
  - Rating average recalculation on create/update/delete
  - Profanity flagging (simple word list → flag for admin)
- **Endpoints:**
  ```
  GET    /locations/:id/reviews
  POST   /locations/:id/reviews
  PUT    /reviews/:id
  DELETE /reviews/:id
  POST   /reviews/:id/reply      (vendor only, own location)
  PUT    /replies/:id
  ```
- **Dependencies:** Task 1.3

### Task 1.5: Bookmark Module (UC08)
- **Description:** Save/unsave locations.
- **Deliverables:**
  - `Bookmark` schema: user_id, location_id (compound unique index — BR-23)
  - Toggle bookmark endpoint
  - List bookmarks for user
- **Endpoints:**
  ```
  POST   /bookmarks/:locationId  (toggle)
  GET    /bookmarks              (list saved)
  ```
- **Dependencies:** Task 1.3

### Task 1.6: Claim Module (UC13, UC20)
- **Description:** Vendor claim ownership flow.
- **Deliverables:**
  - `Claim` schema: vendor_id, location_id, otp_verified, on_site_proof[], business_license?, status (PENDING/APPROVED/REJECTED/RELEASED/REVOKED), admin_notes
  - OTP verification for phone on listing (BR-14)
  - On-site proof upload (geotagged images) via Supabase
  - Claim state machine (P3.4)
  - 1 owner per location enforcement (BR-28)
- **Endpoints:**
  ```
  POST   /claims                 (submit claim — UC13)
  GET    /claims/:id             (view claim detail)
  GET    /claims/queue           (admin: pending claims — UC20)
  PATCH  /claims/:id/status      (admin: approve/reject)
  ```
- **Dependencies:** Task 1.3, Task 1.2

### Task 1.7: Product Module (UC16)
- **Description:** Vendor product management (info-only).
- **Deliverables:**
  - `Product` schema: name, image, description, price?, location_id
  - Max 50 products per location (BR-37)
  - Price always shows disclaimer "Giá tham khảo" (BR-16, BR-36)
- **Endpoints:**
  ```
  GET    /locations/:id/products
  POST   /locations/:id/products
  PUT    /products/:id
  DELETE /products/:id
  ```
- **Dependencies:** Task 1.3

### Task 1.8: Report Module (UC11, UC22)
- **Description:** Community reporting system.
- **Deliverables:**
  - `Report` schema: reporter_id, target_type (location/review), target_id, report_type, description, status (PENDING/RESOLVED/DISMISSED)
  - 1 report per user per target per type (BR-24)
  - "Owner is wrong" type → routes to dispute (UC25)
- **Endpoints:**
  ```
  POST   /reports                (submit report — UC11)
  GET    /reports/queue          (admin: pending — UC22)
  PATCH  /reports/:id/resolve    (admin: resolve/dismiss)
  ```
- **Dependencies:** Task 1.3, Task 1.4

### Task 1.9: Dispute & Duplicate Resolution Module (UC25 + Google-style flows)
- **Description:** Comprehensive ownership dispute and duplicate location resolution system, modeled after Google Business Profile dispute flows.
- **Deliverables:**
  - **`Dispute` schema:** location_id, dispute_type, parties[], evidence[], status, resolution_type, admin_notes, request_access_deadline
  - **Dispute types (enum):**
    - `OWNER_WRONG` — someone claims current owner is wrong
    - `DUPLICATE_LOCATION` — two locations are the same business
    - `SAME_ADDRESS` — multiple businesses at same address
    - `REQUEST_ACCESS` — vendor requests access from current owner
    - `MERGE_REQUEST` — request to merge two duplicate locations
    - `APPEAL_DUPLICATE` — location was incorrectly marked as duplicate
  - **Dispute status state machine:**
    ```
    OPEN → RESOLVED_KEEP / RESOLVED_TRANSFER / RESOLVED_REVOKE / RESOLVED_MERGE
    OPEN → PENDING_EVIDENCE → OPEN (waiting for additional proof)
    REQUEST_ACCESS → OWNER_APPROVED / OWNER_REJECTED / AUTO_TRANSFER (3-day timeout)
    APPEAL_DUPLICATE → APPEAL_APPROVED / APPEAL_REJECTED
    ```
  - **Request Access flow (from Google):**
    - Vendor sends access request to current owner
    - Owner has **3 days** to respond (configurable)
    - Approved → requester gets ownership
    - Rejected → requester can appeal to admin
    - No response after 3 days → requester can claim ownership automatically
    - Timer managed via scheduled job / cron (Bull queue)
  - **Duplicate detection improvements:**
    - Enhanced M1: fuzzy name + same address + same category → flag as potential duplicate
    - "Same address, different businesses" scenario: allowed if different name + distinct signage
    - Admin can mark location as duplicate → hides from search/maps (like Google)
    - Vendor can appeal duplicate marking with evidence (signage photos)
  - **Merge flow:**
    - Admin can merge two duplicate locations
    - Merged location keeps: combined reviews, combined view count, primary location's info
    - Review replies may be lost on merge (warn admin)
    - Both locations must represent same business + same info to merge
  - **Multiple services at same address:**
    - Prevent creating separate locations for same business's different services
    - Guide vendor to add services/products to existing location instead
    - Validation: if name + address match closely, block and suggest editing existing
  - **Business moved to new location:**
    - Instead of creating new location, vendor updates address on existing
    - Old address preserved in history, new address pending re-approval (BR-30)
  - **Decision logic:**
    - Keep current owner (evidence stronger)
    - Transfer ownership (challenger evidence stronger per BR-53)
    - Revoke all (both weak evidence → community-owned)
    - Merge duplicates (combine into one)
    - Unmark duplicate (appeal approved)
- **Endpoints:**
  ```
  POST   /disputes                       (open dispute — any type)
  GET    /disputes                       (admin: list, filter by type/status)
  GET    /disputes/:id                   (detail)
  POST   /disputes/:id/evidence          (add evidence)
  PATCH  /disputes/:id/resolve           (admin: decide)
  POST   /disputes/:id/request-access    (vendor: request access from owner)
  PATCH  /disputes/:id/respond-access    (owner: approve/reject request)
  POST   /disputes/:id/appeal            (vendor: appeal rejection or duplicate mark)
  POST   /disputes/merge                 (admin: merge two locations)
  POST   /disputes/unmark-duplicate      (admin: remove duplicate flag)
  GET    /disputes/check-duplicates      (check if location name+address conflicts)
  ```
- **Dependencies:** Task 1.6, Task 1.8

### Task 1.10: Trust & Reputation Module (M2)
- **Description:** Trust score engine.
- **Deliverables:**
  - `TrustEvent` schema: user_id, event_type, points, timestamp, reference_id
  - Trust score calculation with events:
    - Location approved: +15
    - Report confirmed: +5
    - Review survived: +2
    - Content rejected: -10
    - False report: -10
  - Trust level derivation: RESTRICTED (<0), NEW (0-29), TRUSTED (≥30)
  - Fast-track auto-publish for TRUSTED users (BR-25, BR-51)
  - Admin manual trust adjustment (UC23)
- **Endpoints:**
  ```
  GET    /trust/events/:userId
  POST   /trust/adjust           (admin manual)
  ```
- **Dependencies:** Task 1.2

### Task 1.11: Notification Module (M3)
- **Description:** In-app + email notifications.
- **Deliverables:**
  - `Notification` schema: user_id, type, content, read, reference_type, reference_id
  - Event-driven: emit on location approve/reject, claim approve/reject, review, report resolve, dispute resolve, warn/ban
  - Dispute-specific notifications:
    - Access request received (to current owner)
    - Access request approved/rejected (to requester)
    - Access request auto-transferred (no response in 3 days)
    - Location marked as duplicate (to owner)
    - Duplicate appeal result
    - Merge completed (to affected owners)
    - Same-address dispute opened
    - Evidence requested (3-day deadline)
  - Email templates for each notification type
  - In-app: paginated notification list, mark read
  - Push notifications (optional — Firebase Cloud Messaging)
- **Endpoints:**
  ```
  GET    /notifications          (list, paginated)
  PATCH  /notifications/:id/read
  PATCH  /notifications/read-all
  ```
- **Dependencies:** Task 1.2

### Task 1.12: Admin Module (UC23, UC24, UC26)
- **Description:** Admin management tools.
- **Deliverables:**
  - User management: search, warn/ban/unban, change role, adjust trust (BR-49, BR-50)
  - Category/Tag CRUD with visibility toggle (BR-52)
  - Dashboard stats: total users, locations by status, total reviews (UC26)
  - Audit log: all admin actions logged (BR-43) — `AuditLog` schema
  - Geofence config for Hoa Lac area (BR-40)
- **Endpoints:**
  ```
  GET    /admin/users            (search/filter)
  PATCH  /admin/users/:id        (warn/ban/unban/role/trust)
  GET    /admin/categories
  POST   /admin/categories
  PUT    /admin/categories/:id
  DELETE /admin/categories/:id
  GET    /admin/tags
  POST   /admin/tags
  PUT    /admin/tags/:id
  GET    /admin/dashboard        (stats)
  GET    /admin/audit-logs       (paginated)
  ```
- **Dependencies:** Task 1.2, Task 1.3, Task 1.10

### Task 1.13: Rate Limiting & Guards
- **Description:** Implement all rate limits and access control.
- **Deliverables:**
  - Throttler module with per-endpoint limits
  - Submit location: 3/day/customer (BR-22)
  - Login: 5 failed → lock 15min (BR-05)
  - OTP: max 5 wrong attempts (BR-03)
  - Role-based access control per permission matrix (P9)
  - Guest read-only enforcement (BR-21)
- **Dependencies:** Task 1.2

---

## Phase 2 — Mobile App (React Native / Expo)

### Task 2.1: Mobile Project Setup
- **Description:** Initialize Expo project with navigation and core infrastructure.
- **Deliverables:**
  - Expo SDK 51+ project in `apps/mobile`
  - React Navigation (stack + tab navigators)
  - Auth context / Zustand store
  - Axios/fetch client with JWT interceptor + token refresh
  - Theme system (colors, typography)
  - Splash screen + app icon
- **Dependencies:** Task 0.1

### Task 2.2: Auth Screens (UC01–UC04)
- **Description:** Complete auth flow for mobile.
- **Deliverables:**
  - Welcome/Landing screen
  - Register screen (email, password, role selector)
  - Vendor phone verification (OTP input screen)
  - Login screen
  - Forgot password screen
  - Reset password screen
  - Profile screen (view + edit name, avatar, phone)
  - Form validation with Zod + react-hook-form
- **Dependencies:** Task 2.1, Task 1.2

### Task 2.3: Map & Location Discovery (UC05, UC06, UC12)
- **Description:** Core map experience — the main feature.
- **Deliverables:**
  - Map screen with react-native-maps
  - Custom location pins with clustering (react-native-map-clustering)
  - Location list view (toggle map/list)
  - Search bar + filter (category, tag)
  - Location detail screen:
    - Image carousel
    - Info (name, address, hours, description)
    - Rating average + review count
    - Products section with disclaimer
    - Action buttons: Bookmark, Share, Report, Write Review
    - Mini map + "Open in Maps" button
    - Verified badge (if claimed)
    - "Claim this location" CTA (if vendor + unclaimed)
  - Viewport-based loading (fetch visible area only)
  - Geolocation with accuracy check (BR-42: >50m → manual pin drag)
  - Default center: Hoa Lac when GPS unavailable
  - Trending screen (UC12)
  - Deep linking for share (UC09)
- **Dependencies:** Task 2.1, Task 1.3, Task 1.4, Task 1.5

### Task 2.4: Location Contribution (UC07)
- **Description:** Customer submit new location flow.
- **Deliverables:**
  - Multi-step form: name, description, tags → location pin → photos
  - Map pin picker with drag support
  - Address auto-fill from coordinates (Goong reverse geocoding)
  - Photo picker (1-5 images), upload to Supabase
  - Duplicate detection warning (M1): show similar locations
  - Submit confirmation + "pending review" state
  - Rate limit feedback (3/day)
- **Dependencies:** Task 2.3, Task 1.3

### Task 2.5: Review System (UC10)
- **Description:** Write and manage reviews.
- **Deliverables:**
  - Review form: star rating, text (min 20 chars), optional photos (max 3)
  - Edit existing review (1 per location)
  - Delete own review
  - Review list on location detail
  - Profanity warning display
- **Dependencies:** Task 2.3, Task 1.4

### Task 2.6: Bookmark & Share (UC08, UC09)
- **Description:** Save and share locations.
- **Deliverables:**
  - Bookmark toggle button (heart icon)
  - Saved locations screen (list)
  - Share: generate deep link, copy to clipboard, share via OS share sheet
- **Dependencies:** Task 2.3, Task 1.5

### Task 2.7: Report Flow (UC11)
- **Description:** Report locations or reviews.
- **Deliverables:**
  - Report modal: select type, optional description
  - Confirmation toast
  - "Already reported" feedback
- **Dependencies:** Task 2.3, Task 1.8

### Task 2.8: Vendor Claim Flow (UC13)
- **Description:** Mobile claim submission for vendor.
- **Deliverables:**
  - Claim form: rep name, phone, OTP verification
  - Camera for on-site proof (geotagged photo)
  - Optional business license upload
  - Commitment checkbox + submit
  - Claim status tracking
- **Dependencies:** Task 2.1, Task 1.6

### Task 2.8b: Request Access & Dispute (Mobile)
- **Description:** Mobile flows for requesting access to owned locations and disputing duplicate marks.
- **Deliverables:**
  - "Request Access" button on owned location detail
  - Request form with evidence upload (camera for signage photos)
  - Access request status with countdown timer
  - Duplicate marking notification → appeal flow
  - Same-address warning when creating new location
  - "Business moved?" prompt → redirect to address edit
- **Dependencies:** Task 2.1, Task 1.9

### Task 2.9: Notifications Screen
- **Description:** In-app notification center.
- **Deliverables:**
  - Notification list (paginated)
  - Read/unread state
  - Tap to navigate to referenced object
  - Mark all as read
- **Dependencies:** Task 2.1, Task 1.11

### Task 2.10: Guest Mode & Auth Guards
- **Description:** Handle guest vs authenticated states.
- **Deliverables:**
  - Guest can browse map, view details, search
  - Guest actions (bookmark, review, report, submit, claim) → redirect to login
  - Login prompt modal with "Login" / "Register" / "Cancel" options
  - Session persistence (auto-login with refresh token)
- **Dependencies:** Task 2.1, Task 2.2

---

## Phase 3 — Admin Web Dashboard (Next.js)

### Task 3.1: Admin Web Setup
- **Description:** Initialize Next.js app for admin.
- **Deliverables:**
  - Next.js 14+ (App Router) project in `apps/admin-web`
  - Tailwind CSS + shadcn/ui component library
  - Auth middleware (NextAuth.js or custom JWT)
  - API client (axios/fetch) with token management
  - Sidebar layout with navigation
  - Role guard (admin only)
- **Dependencies:** Task 0.1

### Task 3.2: Admin Auth & Dashboard (UC26)
- **Description:** Login and overview dashboard.
- **Deliverables:**
  - Admin login page
  - Dashboard page:
    - Total users (by role)
    - Locations by status (pie/bar chart)
    - Total reviews
    - Recent activity feed
    - Monthly filter (AF26.1)
- **Dependencies:** Task 3.1, Task 1.12

### Task 3.3: Location Approval Queue (UC19)
- **Description:** Review and approve/reject submitted locations.
- **Deliverables:**
  - Queue page: list of SUBMITTED locations, sorted by date
  - Detail view: all info, images, map preview, duplicate flag
  - Approve button → PUBLISHED + trigger M2 (+trust) + M3 (notify)
  - Reject button → modal with reason → REJECTED + trigger M2 (-trust) + M3
  - Pending re-approval queue (from UC15 vendor edits)
  - Audit log entry for each action
- **Dependencies:** Task 3.1, Task 1.3

### Task 3.4: Claim Approval Queue (UC20)
- **Description:** Review vendor claims.
- **Deliverables:**
  - Queue page: PENDING claims
  - Detail view: OTP status, on-site proof images, business license
  - Approve → set owner + notify vendor
  - Reject → reason + notify vendor
  - "Request more info" action
  - Redirect to UC25 if location already owned
- **Dependencies:** Task 3.1, Task 1.6

### Task 3.5: Location Management (UC21)
- **Description:** Admin manage all locations.
- **Deliverables:**
  - Location list with search, filter by status/category
  - Edit location info
  - Hide (HIDDEN) / Restore (PUBLISHED) actions
  - Soft delete (DELETED) with confirmation
  - Warning if location has active dispute
  - Audit log for each action
- **Dependencies:** Task 3.1, Task 1.3

### Task 3.6: Report Queue (UC22)
- **Description:** Process community reports.
- **Deliverables:**
  - Queue page: PENDING reports, filter by type
  - Detail view: reported object, reporter, reason
  - Actions: edit location, hide location, remove review, dismiss
  - Trust update: correct report → +trust reporter; false report → -trust
  - Link to UC23 (warn/ban user) if severe
  - Link to UC25 if ownership dispute
- **Dependencies:** Task 3.1, Task 1.8

### Task 3.7: User Management (UC23)
- **Description:** Admin manage users.
- **Deliverables:**
  - User list with search, filter by role/status/trust_level
  - User detail: profile, trust history, activity
  - Actions: warn, ban, unban, change role, adjust trust_score
  - Self-ban prevention (BR-49)
  - Minimum 2 admins guard (BR-50)
  - Audit log for each action
- **Dependencies:** Task 3.1, Task 1.12

### Task 3.8: Category & Tag Management (UC24)
- **Description:** CRUD categories and tags.
- **Deliverables:**
  - Category list with subcategories
  - Create/edit/delete category & subcategory
  - Tag list with visibility toggle
  - Create/edit tag
  - Warning when deleting tag in use (EF24.1)
  - Audit log
- **Dependencies:** Task 3.1, Task 1.12

### Task 3.9: Dispute & Duplicate Resolution (UC25 + Google-style flows)
- **Description:** Admin panel for all dispute types, duplicate management, and access requests.
- **Deliverables:**
  - **Dispute Queue page:**
    - Tabs/sections by dispute type: Ownership, Duplicates, Access Requests, Appeals
    - Filter by status (OPEN, PENDING_EVIDENCE, etc.)
    - Badge counts per type
  - **Ownership Dispute detail:**
    - Location info + map preview
    - Side-by-side evidence comparison (both parties)
    - Actions: Keep owner / Transfer ownership / Revoke all (community-owned)
    - "Request more evidence" button (sets PENDING_EVIDENCE + 3-day timer)
    - Flag for ban if fraud detected (AF25.2)
  - **Duplicate Management:**
    - List of locations flagged as potential duplicates (from M1 auto-detection)
    - Duplicate pair detail: compare name, address, photos, coordinates
    - Actions:
      - Confirm duplicate → hide duplicate location (won't appear in search/maps)
      - Merge duplicates → combine into one (reviews merged, warns about reply loss)
      - Not duplicate → dismiss flag
    - Appeal queue: vendors appealing duplicate marking
    - Appeal detail: vendor's evidence (signage photos, business proof)
    - Actions: Approve appeal (unmark duplicate) / Reject appeal
  - **Access Request Management:**
    - List of pending access requests with countdown timers (3-day deadline)
    - Detail: requester info, current owner, request reason
    - Auto-transfer eligibility indicator (if owner didn't respond in 3 days)
    - Actions: approve / reject on behalf of owner (admin override)
  - **Same Address Disputes:**
    - Detect when multiple locations share same address
    - Admin verifies: same business? → merge. Different businesses? → allow if distinct signage
    - Evidence required: fixed signage showing different business names
  - **All actions trigger:**
    - M3 notification to all parties
    - Audit log entry (BR-43)
    - Trust score update where applicable (M2)
- **Dependencies:** Task 3.1, Task 1.9

### Task 3.10: Audit Log Viewer
- **Description:** Searchable audit trail.
- **Deliverables:**
  - Paginated audit log table
  - Filter by: admin user, action type, date range, target object
  - Detail view for each entry
  - Export (optional COULD)
- **Dependencies:** Task 3.1, Task 1.12

---

## Phase 4 — Vendor Portal (Next.js)

### Task 4.1: Vendor Portal Setup
- **Description:** Initialize Next.js app for vendor.
- **Deliverables:**
  - Next.js 14+ (App Router) project in `apps/vendor-portal`
  - Tailwind CSS + shadcn/ui
  - Auth middleware (vendor role only)
  - Responsive layout (mobile-friendly — vendors often use phones)
- **Dependencies:** Task 0.1

### Task 4.2: Vendor Auth (UC01–UC04)
- **Description:** Vendor registration and login.
- **Deliverables:**
  - Register with email, password, phone (OTP verification)
  - Login
  - Forgot/reset password
  - Profile management
- **Dependencies:** Task 4.1, Task 1.2

### Task 4.3: My Locations Dashboard (UC15)
- **Description:** Vendor manages owned locations.
- **Deliverables:**
  - List of owned locations
  - Edit location: hours, description, photos, contact phone
  - Edit name/address → triggers re-approval (PENDING_RE_APPROVAL)
  - Hide location (soft, no delete — BR-35)
  - "Register new location" button (UC14)
- **Dependencies:** Task 4.1, Task 1.3

### Task 4.4: Vendor Register New Location (UC14)
- **Description:** Vendor submits a new location.
- **Deliverables:**
  - Same form as UC07 but marked as Vendor-submitted
  - Duplicate detection (M1)
  - On approval → auto-assign as owner (BR-29)
- **Dependencies:** Task 4.3

### Task 4.5: Product Management (UC16)
- **Description:** CRUD products for owned locations.
- **Deliverables:**
  - Product list per location (max 50 — BR-37)
  - Add/edit product: name, image, description, price (optional)
  - Price disclaimer shown, locked (BR-16)
  - Delete product
- **Dependencies:** Task 4.3, Task 1.7

### Task 4.6: Review Management (UC17)
- **Description:** View and reply to reviews.
- **Deliverables:**
  - Review list per location (newest first)
  - Reply to review (1 reply per review — BR-38)
  - Edit reply
  - Cannot reply to own location's review as customer (BR-18 enforced)
- **Dependencies:** Task 4.3, Task 1.4

### Task 4.7: Location Statistics (UC18)
- **Description:** Basic analytics.
- **Deliverables:**
  - Per-location stats: view count, review count, average rating
  - Time filter: 7 days / 30 days
  - Simple charts (recharts or similar)
- **Dependencies:** Task 4.3

### Task 4.8: Claim Flow (UC13)
- **Description:** Vendor claims an unclaimed location.
- **Deliverables:**
  - Claim button on location detail
  - Claim form with OTP + photo upload
  - Claim status tracking
  - Link from notification when claim approved/rejected
- **Dependencies:** Task 4.1, Task 1.6

### Task 4.8b: Request Access & Dispute Flow (UC25 + Google-style)
- **Description:** Vendor requests access to already-owned locations, disputes duplicate marking, and manages same-address conflicts.
- **Deliverables:**
  - **Request Access button** on claimed location detail (when vendor believes they are the real owner)
  - Request Access form: reason, evidence upload (signage photos, business docs)
  - Access request status tracker:
    - "Waiting for owner response" with 3-day countdown
    - Approved / Rejected / Auto-transferred states
  - **Appeal duplicate marking:**
    - If vendor's location is marked as duplicate → notification + appeal button
    - Appeal form: upload evidence (fixed signage showing distinct business name)
    - Appeal status tracking
  - **Same-address guidance:**
    - When creating new location at existing address → warning: "A business already exists at this address"
    - If different business → require signage evidence of distinct name
    - If same business → redirect to claim existing or add services/products
  - **Business moved flow:**
    - Instead of "Create new location" → prompt "Did your business move? Update the address instead"
    - Address update goes through re-approval (PENDING_RE_APPROVAL)
  - **Multiple services guidance:**
    - Block creating separate location for same business's different services
    - Show message: "Add services to your existing location instead"
- **Dependencies:** Task 4.1, Task 1.9, Task 1.3

### Task 4.9: Vendor Notifications
- **Description:** Notification center for vendor.
- **Deliverables:**
  - Notification list
  - New review alerts
  - Claim status updates
  - Re-approval results
- **Dependencies:** Task 4.1, Task 1.11

---

## Phase 5 — Integration, Testing & Polish

### Task 5.1: End-to-End Integration Testing
- **Description:** Test all 26 use cases across all platforms.
- **Deliverables:**
  - Test matrix covering all 30 UC MF/AF/EF paths (26 original + 4 dispute UCs)
  - API integration tests (Jest + Supertest)
  - Critical path E2E tests (Playwright for web, Detox for mobile)
  - Trust score flow verification
  - State machine transition tests
- **Dependencies:** All Phase 1-4 tasks

### Task 5.2: Goong Maps Integration
- **Description:** Full map integration across platforms.
- **Deliverables:**
  - Map display with Goong tiles
  - Geocoding (address ↔ coordinates)
  - Reverse geocoding
  - Place search autocomplete
  - Error handling & fallback (EF05.2)
- **Dependencies:** Task 2.3, Task 3.1

### Task 5.3: Image Upload Pipeline
- **Description:** Supabase Storage integration.
- **Deliverables:**
  - Upload flow for: avatars, location photos, review photos, claim proof, product photos
  - Image compression before upload
  - Max size enforcement (5MB — BR-31)
  - Format validation
  - CDN URL generation
- **Dependencies:** Task 1.1

### Task 5.4: Email & Notification Service
- **Description:** Email delivery and push notifications.
- **Deliverables:**
  - Email templates (registration, password reset, location approved/rejected, claim result, report result, dispute result, warn/ban)
  - SMTP/SendGrid integration
  - Push notification setup (Firebase Cloud Messaging)
  - Notification preference management (optional)
- **Dependencies:** Task 1.11

### Task 5.5: Performance & Security Hardening
- **Description:** Production readiness.
- **Deliverables:**
  - MongoDB indexes audit (geospatial, text search, compound)
  - API rate limiting review
  - Input sanitization audit
  - CORS policy review
  - JWT secret rotation strategy
  - Image CDN caching headers
  - Mobile app performance profiling
  - Lazy loading / pagination everywhere
- **Dependencies:** All Phase 1-4 tasks

### Task 5.6: Deployment Setup
- **Description:** CI/CD and hosting.
- **Deliverables:**
  - GitHub Actions CI pipeline (lint, test, build)
  - Backend: Docker → Railway / Render / AWS ECS
  - Admin Web + Vendor Portal: Vercel
  - Mobile: EAS Build (Expo) → Play Store / App Store
  - MongoDB Atlas (production)
  - Environment management (dev/staging/prod)
  - Health check endpoints
- **Dependencies:** All tasks

---

## Development Order (Recommended Sprint Plan)

> **Tổng: 7 sprints / 14 tuần** (mở rộng từ 6 sprints do dispute system phức tạp hơn)

```
Sprint 1 (Week 1-2):   Foundation
  ─ Phase 0: Monorepo, Docker, shared lib
  ─ Task 1.1: NestJS scaffold
  ─ Task 2.1: React Native setup
  ─ Task 3.1: Admin web setup
  ─ Task 4.1: Vendor portal setup
  ─ Milestone: All 4 apps boot + shared types compile

Sprint 2 (Week 3-4):   Core Data & Auth
  ─ Task 1.2: Auth module (register/login/OTP/profile)
  ─ Task 1.3: Location module (CRUD + geospatial + state machine)
  ─ Task 2.2: Auth screens (mobile)
  ─ Task 4.2: Vendor auth
  ─ Milestone: Users can register, login, locations stored with geo index

Sprint 3 (Week 5-6):   Map & Discovery
  ─ Task 1.4: Review module
  ─ Task 1.5: Bookmark module
  ─ Task 2.3: Map & location discovery (mobile — core feature)
  ─ Task 3.3: Location approval queue (admin)
  ─ Milestone: Map works on mobile, admin can approve locations

Sprint 4 (Week 7-8):   Contribution & Claims
  ─ Task 1.6: Claim module
  ─ Task 1.7: Product module
  ─ Task 2.4: Location contribution (mobile)
  ─ Task 2.5: Review system (mobile)
  ─ Task 3.4: Claim approval queue (admin)
  ─ Task 4.3: Vendor locations dashboard
  ─ Milestone: Full submit → review → approve → claim flow works

Sprint 5 (Week 9-10):  Reports & Disputes Core
  ─ Task 1.8: Report module
  ─ Task 1.9: Dispute & duplicate resolution module (UC25 + UC25a/b/c/d)
  ─ Task 1.10: Trust & reputation module
  ─ Task 2.6: Bookmark & share (mobile)
  ─ Task 2.7: Report flow (mobile)
  ─ Task 2.8: Vendor claim flow (mobile)
  ─ Task 3.5: Location management (admin)
  ─ Task 3.6: Report queue (admin)
  ─ Milestone: Reports work, dispute resolution backend complete, trust engine running

Sprint 6 (Week 11-12): Disputes UI & Vendor Features
  ─ Task 1.11: Notification module (M3)
  ─ Task 1.12: Admin module (user/category/tag/dashboard)
  ─ Task 1.13: Rate limiting & guards
  ─ Task 2.8b: Request access & dispute (mobile)
  ─ Task 2.9: Notifications screen (mobile)
  ─ Task 2.10: Guest mode & auth guards (mobile)
  ─ Task 3.7: User management (admin)
  ─ Task 3.8: Category & tag management (admin)
  ─ Task 3.9: Dispute & duplicate resolution UI (admin)
  ─ Task 4.4: Vendor register new location
  ─ Task 4.5: Product management (vendor)
  ─ Task 4.6: Review management (vendor)
  ─ Task 4.7: Location statistics (vendor)
  ─ Task 4.8: Claim flow (vendor)
  ─ Task 4.8b: Request access & dispute (vendor)
  ─ Task 4.9: Vendor notifications
  ─ Milestone: All dispute flows end-to-end, vendor portal complete

Sprint 7 (Week 13-14): Polish, Test & Deploy
  ─ Task 3.10: Audit log viewer (admin)
  ─ Task 5.1: E2E integration testing (all 30 UCs)
  ─ Task 5.2: Goong Maps integration polish
  ─ Task 5.3: Image upload pipeline
  ─ Task 5.4: Email & notification service
  ─ Task 5.5: Performance & security hardening
  ─ Task 5.6: Deployment setup (CI/CD, hosting)
  ─ Milestone: Production-ready, all tests pass, deployed
```

### Sprint Dependency Graph

```
Sprint 1 ──→ Sprint 2 ──→ Sprint 3 ──→ Sprint 4 ──→ Sprint 5 ──→ Sprint 6 ──→ Sprint 7
(Foundation)  (Auth+Data)  (Map+Review)  (Claim+Prod)  (Dispute)    (UI+Vendor)  (Deploy)
                                                           │
                                                           └─→ Task 1.9 (dispute backend)
                                                               is the critical path for
                                                               Sprint 6 dispute UI tasks
```

### Critical Path

```
1.1 → 1.2 → 1.3 → 1.6 → 1.9 → 3.9/4.8b → 5.1 → 5.6
(NestJS) (Auth) (Location) (Claim) (Dispute) (Dispute UI) (Test) (Deploy)
```

Dispute module (Task 1.9) is the highest-risk item — it blocks admin dispute UI, vendor request-access, and mobile dispute flows. Schedule it early in Sprint 5.

---

## Key Architecture Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **Monorepo tool** | Turborepo | Simple, fast, good for 4 apps |
| **Mobile framework** | Expo (React Native) | Faster dev, OTA updates, easier build |
| **State management (mobile)** | Zustand | Lightweight, TypeScript-first |
| **Admin/Vendor UI** | shadcn/ui + Tailwind | Accessible, composable, fast to build |
| **Auth strategy** | JWT (access + refresh) | Stateless, works across all 3 apps |
| **File storage** | Supabase Storage | Per spec (external system) |
| **Maps** | Goong Maps | Per spec (external system) |
| **ODM** | Mongoose | Mature, well-supported for MongoDB |
| **API docs** | Swagger/OpenAPI | Auto-generated from NestJS decorators |
| **Validation** | Zod (shared) + class-validator (NestJS) | Type-safe, works in both frontend & backend |
| **Geospatial** | MongoDB 2dsphere | Native geo queries, no extra service |
| **Dedup (M1)** | string-similarity + Haversine | Rule-based per spec, no AI |
| **Job queue** | Bull (Redis-backed) | 3-day access request timeout, scheduled tasks |
| **Dispute model** | Google Business-style | Request-access, duplicate marking, merge, appeal |
| **Location merge** | Admin-initiated | Combine reviews, keep primary info, warn about reply loss |

---

## Database Collections (MongoDB)

```
users             — User accounts
locations         — Places (with 2dsphere index on coordinates)
categories        — Categories
subcategories     — SubCategories (ref category)
tags              — Tags
location_tags     — Many-to-many join (or embedded array)
reviews           — User reviews
replies           — Vendor replies to reviews
bookmarks         — User bookmarks (compound unique index)
claims            — Ownership claims
products          — Vendor products
reports           — Community reports
disputes          — Ownership disputes + duplicate disputes + access requests (type enum)
merges            — Merge history (source location, target location, merged reviews count)
notifications     — In-app notifications
trust_events      — Trust score change log
audit_logs        — Admin action log
otp_codes         — Temporary OTP storage (TTL index: 5 min)
refresh_tokens    — JWT refresh tokens (TTL index)
```

---

## Business Rules Quick Reference (Implementation Checklist)

| Rule | Where Implemented |
|---|---|
| BR-01 Email unique | Auth module — register endpoint |
| BR-02 Vendor phone verify | Auth module — OTP service |
| BR-03 OTP 5min / 5 attempts | OTP service with TTL + counter |
| BR-04 Bcrypt password | Auth module — register |
| BR-05 Login lockout 15min | Auth module — login with counter |
| BR-06 Banned = no session | Auth guard |
| BR-07 Reset = invalidate sessions | Auth module — reset password |
| BR-08 Reset link 15min | OTP service / token service |
| BR-09 Vendor phone change = OTP | Profile update endpoint |
| BR-10 No email change | Profile update validation |
| BR-11 Only PUBLISHED visible | Location query filter |
| BR-12 View dedup | Redis set per user+location (TTL) |
| BR-13 Dedup threshold | M1 service (string-similarity + Haversine) |
| BR-14 Claim = OTP + proof | Claim module |
| BR-15 Verify = physical control | Claim validation logic |
| BR-16 Price disclaimer | Product schema / display |
| BR-17 1 review / user / location | Review unique compound index |
| BR-18 No self-review | Review guard |
| BR-19 Review survived → +trust | Trust event trigger |
| BR-21 Guest read-only | Auth guard on write endpoints |
| BR-22 3 submits/day | Rate limiter on submit endpoint |
| BR-23 1 bookmark / user / location | Bookmark unique compound index |
| BR-24 1 report / user / target / type | Report validation |
| BR-25 TRUSTED fast-track | Location submit flow |
| BR-26 RESTRICTED blocked | Location submit guard |
| BR-27 False report → -trust | Report resolve trigger |
| BR-28 1 owner / location | Claim validation |
| BR-29 Vendor-submit → auto-owner | Location approval trigger |
| BR-30 Name/address change → re-approval | Location edit guard |
| BR-31 Image ≤ 5MB | Upload validation |
| BR-32 Location 1-5 images | Location validation |
| BR-33 Review ≥ 20 chars | Review validation |
| BR-34 Review ≤ 3 images | Review validation |
| BR-35 Vendor no hard delete | Location delete guard |
| BR-36 No cart/checkout | N/A (info-only) |
| BR-37 Max 50 products | Product validation |
| BR-38 1 reply / review | Reply unique index |
| BR-39 Reply own location only | Reply guard |
| BR-40 Hoa Lac geofence | Location validation |
| BR-41 Viewport + clustering | Location query + frontend |
| BR-42 Accuracy > 50m → manual pin | Frontend GPS check |
| BR-43 Admin audit log | AuditLog interceptor |
| BR-44 Trust score events | Trust module triggers |
| BR-45 Claim = OTP + proof match | Claim approval validation |
| BR-46 Claim reject = new claim | Claim module logic |
| BR-47 Soft delete only | Location/Review delete logic |
| BR-48 Only admin remove review | Review delete guard |
| BR-49 No self-ban | User management guard |
| BR-50 Min 2 admins | User management validation |
| BR-51 Trust → auto-publish | Location submit flow |
| BR-52 Tag visibility flag | Tag schema |
| BR-53 Physical evidence priority | Dispute resolution logic |
| BR-54 Revoke → community-owned | Dispute resolution trigger |
| BR-55 Request-access 3-day timeout | Dispute module — auto-transfer if no response |
| BR-56 Duplicate = hidden from search | Location duplicate flag → exclude from queries |
| BR-57 Same address allowed if distinct | Name + signage must differ for same-address locations |
| BR-58 Merge keeps reviews | Merge combines reviews, may lose replies (warn) |
| BR-59 Business moved → update address | Block new location, prompt address edit instead |
| BR-60 Multiple services → one location | Block separate location for same business services |
| BR-61 Appeal duplicate with signage | Vendor uploads signage photo to appeal duplicate mark |
| BR-62 Owner has 3 days to respond access | Scheduled job checks deadline, auto-transfer eligible |

---

*Campus Local Guide — Implementation Plan. 4 apps, 53 tasks, 7 sprints (14 weeks). 30 use cases. Dispute resolution expanded with Google Business Profile model (request-access, duplicate marking, merge, appeal, same-address handling).*
