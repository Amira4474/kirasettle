<?php

namespace App\Enums;

enum StockMovementType: string
{
    /** Goods received (always positive). */
    case StockIn = 'stock_in';

    /** Manual correction with a reason: damage, expiry, count differences (±). */
    case Adjustment = 'adjustment';

    /** Sold at the POS (negative). Milestone 9. */
    case Sale = 'sale';

    /** A voided sale put the goods back (positive). Milestone 10. */
    case Void = 'void';
}
