<?php

namespace App\Policies;

use App\Models\Sale;
use App\Models\User;

class SalePolicy
{
    /** Everyone may open the sales list; cashiers' results are limited to their own sales. */
    public function viewAny(User $user): bool
    {
        return true;
    }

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

    /** Voiding returns stock and cancels revenue: admins only. */
    public function void(User $user, Sale $sale): bool
    {
        return $user->isAdmin();
    }
}
