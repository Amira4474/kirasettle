# Changelog

All notable changes to KiraSettle are recorded here.
Versions follow [Semantic Versioning](https://semver.org/). Before 1.0.0, each completed milestone bumps the minor version.

## [0.5.0] - 2026-12-01

Authentication and the platform console (Milestones 4 and 5 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 4, authentication
- Laravel Sanctum SPA authentication with HttpOnly session cookies and CSRF protection. No tokens in browser storage.
- Separate sign-in for shop staff (`web` guard, tenant database) and platform admins (`platform` guard, central `platform_admins` table on `admin.localhost` only).
- Staff roles (`admin`, `cashier`) and deactivation (`is_active`) through a new tenant migration.
- Sessions bound to their tenant (`ScopeTenantSessions`); a session copied to another shop gets 403.
- Login throttling per tenant, email and IP; generic error messages that don't reveal which accounts exist.
- Commands: `tenants:create` now creates the first admin, plus new `tenants:add-user` and `platform:create-admin`. Passwords are generated and printed once.
- Frontend: `AuthProvider` + `useAuth`, login pages with React Hook Form + Zod, server errors shown on fields, `RequireAuth` / `RequireRole` route guards, role-filtered sidebar, user menu with sign-out, automatic CSRF refresh on 419.

### Added: Milestone 5, platform console
- Console pages on `admin.localhost`: overview (shop counts, newest shops, recent activity), tenant list (search, status filter, pagination via the URL), shop details, migrations, audit log.
- Create shops from the browser: database, tenant migrations and first admin, with the password shown once.
- Suspend, reactivate and delete shops. Deleting is permanent and only allowed for suspended or failed shops, after typing the shop address.
- Tenant migrations console: pending migrations per shop, run for one or all shops, and run history with output (`tenant_migration_runs`).
- Central audit log (`platform_audit_logs`) of sign-ins and every tenant action, including those run from artisan.
- TanStack Query for server data (cache, invalidation after changes), toast notifications, and native `<dialog>` modals.

### Changed
- Missing records on the API answer `{"message": "Not found."}` instead of exposing model class names.

## [0.3.0] - 2026-11-30

First published version: development environment, design system and the multi-tenancy foundation (Milestones 1–3 of [the project plan](docs/PROJECT_PLAN.md)).

### Added

**Milestone 1: environment and scaffolding**
- Docker Compose environment: nginx, PHP 8.4-FPM, MySQL 8.4 LTS and Node 24, served on `http://localhost` and `*.localhost`.
- Laravel 13 API with a versioned `/api/v1/health` endpoint, tested with Pest.
- React 19 + TypeScript 7 + Vite 8 frontend.

**Milestone 2: design system, layout and routing**
- Tailwind CSS v4 design tokens and UI components: Button, Input, Card, Badge, Spinner, PageHeader, EmptyState.
- Responsive SaaS layout with sidebar, top bar and mobile navigation.
- React Router route trees chosen by hostname: landing page, platform console (`admin.localhost`) and tenant app (`{tenant}.localhost`).
- Vitest + React Testing Library test setup.

**Milestone 3: multi-tenancy foundation**
- Database-per-tenant multi-tenancy with `stancl/tenancy`: a central database for the tenant registry, plus one `tenant_<id>` database per shop.
- `TenantProvisioningService`, which creates the database, runs tenant migrations and records the `active` or `failed` status.
- Strict subdomain identification, with JSON errors `tenant_not_found` (404), `tenant_suspended` (403) and `tenant_unavailable` (503).
- `GET /api/v1/tenant` endpoint and the `tenants:create` / `tenants:set-status` artisan commands.
- Tenant ID whitelist (`App\Rules\TenantId`), because the ID becomes part of a MySQL database name.
- Isolation tests proving one tenant cannot see another tenant's data.
- Frontend `TenantGate`: loads the shop, provides it through React Context, and shows full-page states for missing, suspended or unavailable shops.
- Shared axios API client with a typed error helper.

### Not yet implemented
- Authentication and roles (Milestone 4), the platform console's tenant management (Milestone 5), and all POS and inventory features (Milestones 6–11).
