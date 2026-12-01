<?php

namespace App\Models\Central;

use App\Enums\MigrationRunStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Stancl\Tenancy\Database\Concerns\CentralConnection;

/**
 * One "run tenant migrations" for one tenant (central database).
 *
 * @property int $id
 * @property string $tenant_id
 * @property int|null $platform_admin_id
 * @property MigrationRunStatus $status
 * @property string|null $output
 * @property \Illuminate\Support\Carbon $started_at
 * @property \Illuminate\Support\Carbon|null $finished_at
 */
#[Fillable(['tenant_id', 'platform_admin_id', 'status', 'output', 'started_at', 'finished_at'])]
class TenantMigrationRun extends Model
{
    use CentralConnection;

    public $timestamps = false; // started_at / finished_at say more than created_at / updated_at

    protected function casts(): array
    {
        return [
            'status' => MigrationRunStatus::class,
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<PlatformAdmin, $this> */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(PlatformAdmin::class, 'platform_admin_id');
    }
}
