<?php

namespace App\Models\Central;

use Database\Factories\PlatformAdminFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Stancl\Tenancy\Database\Concerns\CentralConnection;

/**
 * A KiraSettle staff member who manages tenants (platform console).
 *
 * CentralConnection pins this model to the central database, so it can
 * never be read from or written to a tenant database by accident.
 * Authenticated by the "platform" guard.
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property bool $is_active
 */
#[Fillable(['name', 'email', 'password', 'is_active'])]
#[Hidden(['password', 'remember_token'])]
class PlatformAdmin extends Authenticatable
{
    /** @use HasFactory<PlatformAdminFactory> */
    use CentralConnection, HasFactory;

    /** The factory lives in Database\Factories, not Database\Factories\Central. */
    protected static function newFactory(): PlatformAdminFactory
    {
        return PlatformAdminFactory::new();
    }

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }
}
