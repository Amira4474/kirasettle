<?php

namespace App\Http\Controllers\Api\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\SettingsRequest;
use App\Http\Resources\SettingsResource;
use App\Models\ShopSetting;
use Illuminate\Support\Facades\Gate;

class SettingsController extends Controller
{
    /** GET /api/v1/settings */
    public function show(): SettingsResource
    {
        $settings = ShopSetting::current();
        Gate::authorize('view', $settings);

        return new SettingsResource($settings);
    }

    /** PUT /api/v1/settings (admins) */
    public function update(SettingsRequest $request): SettingsResource
    {
        $settings = ShopSetting::current();
        Gate::authorize('update', $settings);

        $settings->update($request->safe()->except('name'));
        // The display name is the tenant's name in the central database
        // (the Tenant model always uses the central connection).
        tenant()->update(['name' => $request->validated('name')]);

        return new SettingsResource($settings);
    }
}
