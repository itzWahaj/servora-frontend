# Foodie's Lounge — Admin

Next.js ops console for restaurant owners, kitchen, and waiters — and a Servora platform layer for provisioning tenants. The Foodie's Lounge brand leads the first screen: live orders, kitchen board, waiter POS with menu images, staff, tables, vouchers, settings with unsaved-change guards, and Android APK publishing. All calls go through `/api/proxy` to the Django API with JWT and `X-Restaurant-Id`, so one deploy can switch restaurants without rebuilding the app.

Kitchen and waiter roles get a tighter sidebar; platform admins manage restaurants, users, and payment credentials. The UI is intentionally warm (cream / chocolate) and built for a busy service floor, not a generic SaaS shell.

![Dashboard](docs/dashboard-screenshot.jpg)

![Architecture](docs/architecture.jpg)

```text
┌──────────────────────────────────────────┐
│  Admin shell (AuthGuard · Sidebar)       │
│  Kitchen · Waiter POS · Orders · Menu    │
│  Staff · Tables · Vouchers · Settings    │
│  Platform: Restaurants · Users · Audit   │
└───────────────────┬──────────────────────┘
                    │  /api/proxy  (+ /api/media)
                    ▼
           Django multi-tenant API
```

## Quick start

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=/api/proxy/api
# DJANGO_ORIGIN=http://127.0.0.1:8000   # or VPS :8003
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in with an owner/admin membership for restaurant routes, or a platform admin for `/platform/*`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local Next.js |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
