<?php

namespace App\Enums;

/** Role of a tenant staff member (users.role in each tenant database). */
enum UserRole: string
{
    /** Manages the shop: catalogue, stock, users, reports, settings. */
    case Admin = 'admin';

    /** Uses the POS; read-only catalogue; sees own sales. */
    case Cashier = 'cashier';
}
