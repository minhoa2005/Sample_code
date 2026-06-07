# Campus Local Guide

> Ứng dụng hyperlocal khám phá địa điểm quanh khu sinh viên Hòa Lạc

## Tech Stack

| App | Technology | Port |
|---|---|---|
| **Backend API** | NestJS + MongoDB + Redis | `localhost:3000` |
| **Mobile** | React Native (Expo) | `localhost:8081` |
| **Admin Web** | Next.js + Tailwind CSS | `localhost:3001` |
| **Vendor Portal** | Next.js + Tailwind CSS | `localhost:3002` |

## Quick Start

### 1. Start databases

```bash
docker-compose up -d
```

### 2. Install dependencies

```bash
npm install
```

### 3. Seed database

```bash
npm run db:seed
```

### 4. Run development

```bash
# All apps
npm run dev

# Or individually
npm run dev:api       # Backend API
npm run dev:mobile    # Mobile app
npm run dev:admin     # Admin dashboard
npm run dev:vendor    # Vendor portal
```

### 5. Access

| Service | URL |
|---|---|
| API Docs (Swagger) | http://localhost:3000/docs |
| Admin Dashboard | http://localhost:3001 |
| Vendor Portal | http://localhost:3002 |
| MongoDB Express | http://localhost:8081 |

## Test Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@campusguide.vn | Admin123! |
| Customer | customer@test.com | Customer123! |
| Vendor | vendor@test.com | Vendor123! |

## Project Structure

```
campus-local-guide/
├── apps/
│   ├── api/                 # NestJS Backend
│   │   └── src/
│   │       ├── auth/        # Authentication (UC01-04)
│   │       ├── locations/   # Location CRUD (UC05-07, 14-15, 21)
│   │       ├── reviews/     # Reviews & Replies (UC10, 17)
│   │       ├── bookmarks/   # Bookmarks (UC08)
│   │       ├── claims/      # Ownership Claims (UC13, 20)
│   │       ├── products/    # Products (UC16)
│   │       ├── reports/     # Reports (UC11, 22)
│   │       ├── disputes/    # Disputes & Duplicates (UC25, 25a-d)
│   │       ├── notifications/
│   │       ├── trust/       # Trust & Reputation
│   │       └── admin/       # Admin Management (UC23-24, 26)
│   ├── mobile/              # React Native (Expo)
│   ├── admin-web/           # Next.js Admin Dashboard
│   └── vendor-portal/       # Next.js Vendor Portal
├── libs/
│   └── shared/              # Shared types, enums, constants, utils
├── docker-compose.yml
└── package.json
```

## Features Implemented

### Authentication (UC01-04)
- ✅ Register (email/password/role)
- ✅ Login with JWT (access + refresh)
- ✅ Vendor phone OTP verification
- ✅ Forgot/Reset password
- ✅ Profile management

### Location (UC05-07, 14-15, 21)
- ✅ Search with geospatial queries
- ✅ Viewport-based loading
- ✅ Duplicate detection (M1)
- ✅ Location state machine (SUBMITTED → PUBLISHED/REJECTED/HIDDEN)
- ✅ Ownership management
- ✅ Geofence validation (Hoa Lac area)

### Reviews (UC10, 17)
- ✅ Create/Edit/Delete reviews
- ✅ Vendor reply (1 per review)
- ✅ Rating average recalculation
- ✅ Profanity flagging

### Claims (UC13, 20)
- ✅ Vendor claim submission
- ✅ OTP + on-site proof verification
- ✅ Admin approve/reject

### Products (UC16)
- ✅ CRUD products per location
- ✅ Price disclaimer
- ✅ Max 50 products limit

### Reports (UC11, 22)
- ✅ Report locations/reviews
- ✅ Admin queue + resolve/dismiss

### Disputes (UC25, 25a-d) — Google Business-style
- ✅ Ownership disputes
- ✅ Request Access (3-day timeout)
- ✅ Duplicate marking + hiding
- ✅ Merge duplicate locations
- ✅ Appeal duplicate marking
- ✅ Same-address handling

### Trust & Reputation
- ✅ Trust score engine (M2)
- ✅ Trust levels (RESTRICTED/NEW/TRUSTED)
- ✅ Fast-track for TRUSTED users

### Notifications (M3)
- ✅ In-app notifications
- ✅ 17 notification types

### Admin Dashboard
- ✅ Dashboard with stats
- ✅ Location approval queue
- ✅ Claim approval queue
- ✅ Report queue
- ✅ Dispute management
- ✅ User management (warn/ban/unban)
- ✅ Category & Tag CRUD
- ✅ Audit log

### Vendor Portal
- ✅ My locations management
- ✅ Product CRUD
- ✅ Review management + reply
- ✅ Basic statistics

## Business Rules

62 business rules implemented (BR-01 to BR-62). See `Campus-Local-Guide-Master-Spec.md` for full catalog.

## API Endpoints

See Swagger docs at http://localhost:3000/docs for full API documentation.

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Key variables:
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — JWT signing secret
- `GOONG_API_KEY` — Goong Maps API key
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` — Supabase Storage
