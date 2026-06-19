# Eventora — Architecture Overview

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | Modular MPA (vanilla HTML/CSS/JS) on Firebase Hosting |
| Auth | Firebase Authentication (email/password) |
| Database | Cloud Firestore |
| Backend logic | Cloud Functions (Node.js 20) |
| Storage | Cloud Storage (rules scaffolded, used in later phases) |
| Local dev | Firebase Emulator Suite |

## System Diagram

```
Browser (MPA)
    │
    ├── Firebase Auth ──────► onUserCreate Function ──► users/{uid}
    ├── Firestore (read/write per rules)
    └── Hosting (static assets)

Emulator Suite (local)
    Auth :9099 │ Firestore :8080 │ Functions :5001 │ Hosting :5000 │ UI :4000
```

## Folder Map

```
eventora/
├── public/                 # Static frontend (Firebase Hosting root)
│   ├── index.html          # Landing page
│   ├── auth/               # Login, register, forgot-password
│   ├── student/            # Student portal shells
│   ├── organizer/          # Organizer portal shells
│   ├── admin/              # Admin portal shells
│   ├── css/                # Design tokens, base, components, layouts, themes
│   └── js/
│       ├── config/         # Firebase init + local config (gitignored)
│       ├── core/           # auth, guards, firestore, theme, errors
│       ├── components/     # navbar, toast
│       └── pages/          # Page-specific entry scripts
├── functions/              # Cloud Functions
│   └── src/auth/           # onUserCreate bootstrap
├── docs/                   # Architecture and phase documentation
├── firestore.rules         # Deny-by-default; users collection rules
├── storage.rules           # Deny-by-default until Phase 3+
└── firebase.json           # Hosting, emulators, functions config
```

## Data Model (Phase 0)

### `users/{userId}`

| Field | Type | Client writable |
|-------|------|-----------------|
| `email` | string | No |
| `displayName` | string | Yes (self) |
| `role` | string | No (Function only) |
| `departmentId` | string | Yes (self) |
| `preferences.theme` | string | Yes (self) |
| `status` | string | No |
| `createdAt` | timestamp | No |
| `updatedAt` | timestamp | Yes |

## Role Model

| Role | Portal | Phase introduced |
|------|--------|------------------|
| `student` | `/student/dashboard.html` | Phase 0 (default on signup) |
| `organizer` | `/organizer/dashboard.html` | Phase 3 |
| `admin` | `/admin/dashboard.html` | Phase 4 (custom claims) |

## Security Posture

- Firestore: deny all collections except `users` with field-level update restrictions
- Storage: deny all until organizer uploads (Phase 3)
- `users.role` and `users.status` are never client-writable
- Custom claims for role enforcement arrive in Phase 4

## Development Phases

| Phase | Focus |
|-------|-------|
| 0 | Setup, auth, design system (current) |
| 1 | Public event discovery |
| 2 | Student registration + QR tickets |
| 3 | Organizer tools |
| 4 | Admin analytics + roles |
| 5 | Advanced SaaS features |
| 6 | Production launch |
