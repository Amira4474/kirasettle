<?php

namespace App\Policies;

use App\Models\Sale;
use App\Models\User;

class SalePolicy
{
    /** Every active staff member can ring up sales. */
    public function create(User $user): bool
    {
        return true;
    }

    /** Admins see every receipt; cashiers only their own. */
    public function view(User $user, Sale $sale): bool
    {
        return $user->isAdmin() || $sale->user_id === $user->id;
    }
}
