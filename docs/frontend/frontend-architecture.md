# Frontend Architecture

## Technology Stack
- **React 19** + **TypeScript** (strict mode)
- **Vite 6** with `/api` development proxy to Spring Boot (`http://localhost:33400`)
- **Tailwind CSS v4** + centralized CSS variables (`src/styles/theme.css`)
- **React Router v7** (`ProtectedRoute`, `RoleRoute`)
- **Axios** (`src/services/apiClient.ts`) + **TanStack Query**
- **React Hook Form** + **Zod** (`src/validation/authSchema.ts`)
- **Lucide React** icons + **Motion** (`prefers-reduced-motion` aware)

## Folder Structure
- `src/assets/` — SVG logo (`MidasCoreLogo.tsx`) and auth illustration
- `src/components/ui/` — Reusable primitives (`Button`, `Input`, `PasswordInput`, `Card`, `Badge`, `Spinner`, `Skeleton`, `Alert`, `Toast`, `Dropdown`, `ThemeToggle`)
- `src/components/layout/` — `Sidebar`, `SidebarItem`, `Topbar`, `MobileNavigation`, `UserMenu`, `PageHeader`
- `src/components/auth/` — `LoginForm`, `RegisterForm`, `AuthBrandPanel`
- `src/layouts/` — `AuthLayout`, `DashboardLayout`
- `src/pages/` — `LoginPage`, `RegisterPage`, `SessionExpiredPage`, `DashboardHome`, error pages
- `src/context/` & `src/hooks/` — `AuthContext`, `ThemeContext`, `useAuth`, `useTheme`
- `src/routes/` — `AppRoutes`, `ProtectedRoute`, `RoleRoute`
- `src/services/` — `apiClient`, `authService`, `profileService`
