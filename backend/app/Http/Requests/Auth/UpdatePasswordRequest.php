<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

/**
 * A signed-in user changing their OWN password, in the tenant app or the
 * platform console. The current password is required, so a session left
 * open on a shared till can't be used to take over the account.
 */
class UpdatePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // any signed-in user may change their own password
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $guard = $this->routeIs('platform.*') ? 'platform' : 'web';

        return [
            'current_password' => ['required', 'string', "current_password:{$guard}"],
            'password' => ['required', 'string', 'confirmed', 'different:current_password', Password::min(8)->letters()->numbers(), 'max:255'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'current_password.current_password' => 'Your current password is incorrect.',
            'password.different' => 'Choose a password different from your current one.',
            'password.confirmed' => 'The two new passwords do not match.',
        ];
    }
}
