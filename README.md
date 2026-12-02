# StayWise BLR

A Bengaluru-wide PG and hostel discovery platform built for students and working professionals using React, Vite, Tailwind CSS, React Router, and Firebase (Authentication, Cloud Firestore, and Firebase Storage), with a built-in Local Demo Mode when Firebase credentials are not yet configured.

## Key Features

- **Bengaluru Discovery Homepage**: Search by locality, landmark/keyword, and gender preference; browse popular Bengaluru localities; explore featured stays.
- **Interactive Search & Filtering**: Filter by locality, monthly rent range, gender preference (`Male`, `Female`, `Co-living`), occupancy (`Single`, `Double`, `Triple`, `4-Sharing`), meals, Wi-Fi, laundry, AC, and bed availability, plus sorting.
- **Property Detail Pages**: Multi-image gallery, monthly rent, deposit & notice period breakdown, facilities checklist, full Bengaluru address, owner contact info, and tenant enquiry form.
- **Save Favourites**: Shortlist PGs with instant heart toggles (synced to Firestore for signed-in Firebase users or `localStorage` for guest/demo users).
- **Authentication**: User registration and sign-in with role support (`Tenant` or `PG Owner`).
- **Owner Dashboard**: Add, edit, and delete PG listings with multi-image uploads, toggle room availability, and view/update tenant enquiries (`New`, `Contacted`, `Visit Scheduled`, `Closed`) with internal notes.
- **Local Demo Mode**: Automatically activates when `.env.local` Firebase keys are absent, using clearly labelled sample Bengaluru listings (`isDemo: true`) and one-click demo Tenant/Owner logins.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   Without Firebase environment variables, the app starts in **Local Demo Mode** immediately.

## Connecting Firebase (Production / Live Mode)

1. Create a Firebase project at the [Firebase Console](https://console.firebase.google.com/) and add a **Web App**.
2. Enable **Authentication** → **Email/Password**.
3. Create a **Cloud Firestore** database.
4. Enable **Firebase Storage**.
5. Copy `.env.example` to `.env.local` and fill in your Firebase credentials:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
   *(`.env.local` is gitignored so secrets are never committed.)*
6. Deploy the included security rules (`firestore.rules` and `storage.rules`) to your Firebase project.

## Production Build

```bash
npm run build
```
