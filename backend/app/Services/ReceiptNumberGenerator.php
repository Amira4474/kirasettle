<?php

namespace App\Services;

use App\Models\ShopSetting;
use Illuminate\Support\Facades\DB;

/**
 * Receipt numbers: KS-YYYYMMDD-0001, restarting at 1 every day.
 *
 * The counter lives in `receipt_sequences`, one row per day. MySQL's
 *   INSERT … ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1)
 * creates or increments the row in ONE atomic statement and remembers the
 * new value for this connection (read back with LAST_INSERT_ID()). Two
 * checkouts at the same moment can't get the same number, including the
 * very first sale of the day, when the row doesn't exist yet.
 *
 * Must be called inside the checkout transaction: the row stays locked until
 * the sale commits, and a rolled-back sale gives its number back.
 */
class ReceiptNumberGenerator
{
    public function next(): string
    {
        // The shop's local date: a sale at 01:00 in Kuala Lumpur belongs to that
        // day, not to the previous day in UTC.
        $today = now(ShopSetting::current()->timezone);

        DB::statement(
            'INSERT INTO receipt_sequences (`date`, last_number) VALUES (?, LAST_INSERT_ID(1))
             ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1)',
            [$today->toDateString()],
        );
        $number = (int) DB::selectOne('SELECT LAST_INSERT_ID() AS n')->n;

        return sprintf('KS-%s-%04d', $today->format('Ymd'), $number);
    }
}
