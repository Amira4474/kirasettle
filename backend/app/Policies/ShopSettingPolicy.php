<?php

namespace App\Policies;

use App\Models\ShopSetting;
use App\Models\User;

class ShopSettingPolicy
{
    /** The POS needs the currency and receipt texts: all staff read. */
    public function view(User $user, ShopSetting $settings): bool
    {
        return true;
    }

    public function update(User $user, ShopSetting $settings): bool
    {
        return $user->isAdmin();
    }
}
