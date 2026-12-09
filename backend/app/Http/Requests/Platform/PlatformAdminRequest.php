<?php

namespace App\Http\Requests\Platform;

use App\Models\Central\PlatformAdmin;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Add and edit a platform admin.
 *
 * Lock-out protection: you can't deactivate yourself. Whoever is editing is
 * always an active admin who stays active, so the console can never end up
 * with no active admin.
 */
class PlatformAdminRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // every platform admin may manage platform admins
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        /** @var PlatformAdmin|null $target */
        $target = $this->route('admin');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique(PlatformAdmin::class, 'email')->ignore($target)],
            'is_active' => [$target ? 'required' : 'prohibited', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            /** @var PlatformAdmin|null $target */
            $target = $this->route('admin');

            if ($target && $target->is($this->user('platform')) && ! $this->boolean('is_active')) {
                $validator->errors()->add('is_active', "You can't deactivate your own account.");
            }
        }];
    }
}
