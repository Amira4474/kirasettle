# KiraSettle — Backend (Laravel API)

The Laravel 13 REST API for KiraSettle. It is run through Docker Compose from the project root.
See the [main README](../README.md) for setup and commands.

| Path | Purpose |
|---|---|
| `routes/api.php` | Central API routes (`/api/v1/...` on central domains) |
| `routes/tenant.php` | Tenant API routes, served inside each tenant's database |
| `database/migrations/` | Central database migrations |
| `database/migrations/tenant/` | Migrations run in every tenant database |
| `app/Services/` | Business workflows, e.g. tenant provisioning |
| `tests/Feature/` | Pest feature tests (run against MySQL) |

```bash
docker compose exec php ./vendor/bin/pest
```
