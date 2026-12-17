# MidasCore Frontend (Phases 7.1 – 7.5)

React 19 + TypeScript + Vite + Tailwind CSS v4 frontend for MidasCore 2.0, covering authentication & role-scoped navigation (Phase 7.1), financial dashboard, transfers & history (Phase 7.2), Financial Analytics, Customer 360, Segmentation & ML Fraud Monitoring (Phase 7.3), Midas AI Conversational Assistant (Phase 7.4), and Admin User Management, Security Audit Logs, Profile, Settings & Optimization (Phase 7.5).

## Prerequisites

- Node.js 22+ and npm 10+
- Spring Boot backend running on `http://localhost:33400`

## Windows PowerShell Commands

```powershell
cd frontend
npm install
npm run dev
```

Other scripts:
- `npm run build` — TypeScript project build + Vite production bundle
- `npm run lint` — ESLint checks
- `npm run typecheck` — `tsc --noEmit`
- `npm run test` — Vitest + React Testing Library suite

## Environment Configuration

Copy `.env.example` to `.env` if you need custom ports:

```ini
VITE_API_BASE_URL=/api
VITE_BACKEND_PROXY_TARGET=http://localhost:33400
```

Vite proxies `/api/*` requests to `VITE_BACKEND_PROXY_TARGET` during development.
