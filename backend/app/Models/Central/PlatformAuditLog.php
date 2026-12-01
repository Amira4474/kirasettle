<?php

namespace App\Models\Central;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Stancl\Tenancy\Database\Concerns\CentralConnection;

/**
 * One platform action (central database). Append-only: never updated.
 *
 * @property int $id
 * @property int|null $platform_admin_id
 * @property string $action
 * @property string|null $tenant_id
 * @property array<string, mixed>|null $meta
 * @property \Illuminate\Support\Carbon $created_at
 */
#[Fillable(['platform_admin_id', 'action', 'tenant_id', 'meta'])]
class PlatformAuditLog extends Model
{
    use CentralConnection;

    /** Only created_at exists: audit entries are never updated. */
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['meta' => 'array', 'created_at' => 'datetime'];
    }

    /** @return BelongsTo<PlatformAdmin, $this> */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(PlatformAdmin::class, 'platform_admin_id');
    }
}
