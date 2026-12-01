<?php

namespace App\Enums;

enum SaleStatus: string
{
    case Completed = 'completed';
    /** Cancelled afterwards; stock returned (Milestone 10). */
    case Voided = 'voided';
}
