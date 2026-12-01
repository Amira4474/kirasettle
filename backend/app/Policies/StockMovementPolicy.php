<?php

namespace App\Policies;

use App\Models\User;

/** Stock history: everyone reads it; only admins record stock-in and adjustments. */
class StockMovementPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }
}
