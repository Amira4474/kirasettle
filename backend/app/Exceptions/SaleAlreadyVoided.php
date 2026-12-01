<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class SaleAlreadyVoided extends RuntimeException
{
    public function render(): JsonResponse
    {
        return response()->json(['message' => 'This sale has already been voided.', 'code' => 'sale_already_voided'], 409);
    }
}
