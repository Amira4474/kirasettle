<?php

namespace App\Http\Resources\Platform;

use App\Models\Central\TenantMigrationRun;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TenantMigrationRun */
class MigrationRunResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'status' => $this->status->value,
            'output' => $this->output,
            'admin' => $this->admin ? ['id' => $this->admin->id, 'name' => $this->admin->name] : null,
            'started_at' => $this->started_at->toIso8601String(),
            'finished_at' => $this->finished_at?->toIso8601String(),
        ];
    }
}
