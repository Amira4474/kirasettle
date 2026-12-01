<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\User;

/**
 * Who may do what with categories.
 *
 * A Policy groups the authorisation rules for one model. Laravel finds it by
 * naming convention (App\Models\Category → App\Policies\CategoryPolicy), and
 * Gate::authorize('update', $category) calls update() below with the signed-in
 * user. Returning false produces a 403 response.
 *
 * Rule from the plan: cashiers read the catalogue, admins manage it.
 */
class CategoryPolicy
{
    public function viewAny(User $user): bool
    {
        return true; // every signed-in staff member
    }

    public function view(User $user, Category $category): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, Category $category): bool
    {
        return $user->isAdmin();
    }

    public function delete(User $user, Category $category): bool
    {
        return $user->isAdmin();
    }
}
