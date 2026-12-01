<?php

namespace App\Http\Requests\Tenant;

use App\Models\ShopSetting;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // ShopSettingPolicy is checked in the controller
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'currency' => ['required', Rule::in(ShopSetting::CURRENCIES)],
            'timezone' => ['required', 'timezone:all'], // any valid IANA name, e.g. "Asia/Kuala_Lumpur"
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:500'],
        ];
    }
}
