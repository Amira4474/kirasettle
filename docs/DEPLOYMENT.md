# KiraSettle — Deployment guide

The repository ships a **development** environment (Docker Compose with Vite's dev server). This guide describes what changes for a production deployment, and which parts are not built yet.

## Target architecture

```
                      *.kirasettle.example  (wildcard DNS → one server)
                                   │
                ┌──────────────────▼──────────────────┐
                │ Reverse proxy (Caddy or nginx)      │  TLS: wildcard certificate
                │  /api, /sanctum → php-fpm           │
                │  everything else → frontend/dist    │  static files, SPA fallback to index.html
                └──────────────────┬──────────────────┘
                                   │
                          php-fpm (Laravel)
                                   │
                    MySQL 8.4: central DB + one DB per shop
```

The SPA and the API stay on the **same host** (`acme.kirasettle.example/api/...`). That keeps Sanctum's cookie authentication, CSRF and tenant identification by subdomain working exactly as in development.

## 1. Domains and TLS

- DNS: `kirasettle.example` and `*.kirasettle.example` → the server.
- TLS: a **wildcard certificate** for `*.kirasettle.example` needs the ACME **DNS-01** challenge. Use Caddy with your DNS provider's plugin, or certbot with a DNS plugin.
- Laravel settings (`backend/.env`):

  ```dotenv
  APP_ENV=production
  APP_DEBUG=false
  APP_URL=https://kirasettle.example

  TENANCY_BASE_DOMAIN=kirasettle.example
  TENANCY_CENTRAL_DOMAINS=kirasettle.example,admin.kirasettle.example
  TENANCY_PLATFORM_DOMAIN=admin.kirasettle.example

  SESSION_SECURE_COOKIE=true   # cookies only over HTTPS
  SESSION_DOMAIN=null          # host-only cookies: each shop keeps its own
  ```

- Frontend build: `VITE_CENTRAL_DOMAIN=kirasettle.example npm run build`.

## 2. MySQL

| Requirement | Why |
|---|---|
| **Timezone tables loaded** (`mysql_tzinfo_to_sql /usr/share/zoneinfo \| mysql -u root mysql`) | Reports and the dashboard group sales by the shop's local day with `CONVERT_TZ()`. Most managed MySQL services ship them. |
| **Default durability settings** | `docker/mysql/conf.d/kirasettle.cnf` relaxes `innodb_flush_log_at_trx_commit`, `sync_binlog`, the binary log and the doublewrite buffer *for local development only*. Never copy those lines to production. |
| An app user with `ALL` on the central database **and** on `` `tenant\_%`.* `` (see `docker/mysql/init/01-grants.sh`) | Provisioning creates and drops one database per shop. The user needs no global privileges and is never root. |
| Backups of **every** database | Each shop has its own database (`tenant_<id>`). Back up the central DB plus all `tenant_*` DBs (e.g. a `mysqldump` loop over `SHOW DATABASES LIKE 'tenant\_%'`, or the provider's snapshot feature). |

## 3. Application release steps

```bash
# Backend
composer install --no-dev --optimize-autoloader
php artisan config:cache
php artisan route:cache
php artisan migrate --force          # central database
php artisan tenants:migrate          # every shop's database (or: platform console → Migrations)

# Frontend
npm ci
VITE_CENTRAL_DOMAIN=kirasettle.example npm run build   # → frontend/dist (served as static files)
```

- PHP: enable **OPcache**, use `php.ini-production`, and keep `APP_DEBUG=false` (debug mode shows stack traces).
- Tenant migrations must be **backward-compatible** (add columns rather than rename or drop them in one step). For a while, some shops may run the new code on the old schema until `tenants:migrate` reaches them. The platform console shows pending migrations per shop.
- Create the first platform admin with `php artisan platform:create-admin`. Add the others from the console (System → Platform admins).

## 4. Security checklist

- [ ] `APP_DEBUG=false`, a unique `APP_KEY`, `SESSION_SECURE_COOKIE=true`
- [ ] HTTPS everywhere (redirect HTTP → HTTPS), HSTS once confirmed working
- [ ] The database user can only reach the central DB and `tenant_*` databases
- [ ] MySQL not reachable from the internet
- [ ] Backups of all databases tested by an actual restore
- [ ] Login rate limiting stays enabled (5 attempts per minute per shop, email and IP)

## Not built yet

These belong to a future iteration and are deliberately not part of the MVP:

- **Production Docker images** (multi-stage: a PHP image with the app baked in, and an nginx/Caddy image with `frontend/dist`). The current Dockerfiles are for development.
- **Queued provisioning:** creating a shop runs synchronously in the request (a few seconds). With a queue worker it could run in the background, and the console would poll its status.
- **Redis** for cache and sessions, which would also allow stancl's cache tenancy bootstrapper.
- Monitoring and error tracking (e.g. Sentry), uptime checks on `/up`.
