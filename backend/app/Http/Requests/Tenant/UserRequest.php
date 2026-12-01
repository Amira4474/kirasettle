<?php

namespace App\Http\Requests\Tenant;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create and update a staff account.
 *
 * Lock-out protection: an admin can't remove their OWN admin role or
 * deactivate themselves. Since whoever is editing is always an active admin
 * who keeps that status, the shop can never end up without an active admin.
 */
class UserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // UserPolicy is checked in the controller
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        /** @var User|null $target */
        $target = $this->route('user');

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique(User::class, 'email')->ignore($target)],
            'role' => ['required', Rule::enum(UserRole::class)],
            'is_active' => [$target ? 'required' : 'sometimes', 'boolean'],
        ];
    }

    /** Extra checks that need the other fields: Laravel runs these after rules(). */
    public function after(): array
    {
        return [function (Validator $validator) {
            /** @var User|null $target */
            $target = $this->route('user');
            if (! $target || ! $target->is($this->user())) {
                return;
            }

            if ($this->input('role') !== UserRole::Admin->value) {
                $validator->errors()->add('role', "You can't remove your own admin access. Ask another admin.");
            }
            if (! $this->boolean('is_active')) {
                $validator->errors()->add('is_active', "You can't deactivate your own account.");
            }
        }];
    }
}
