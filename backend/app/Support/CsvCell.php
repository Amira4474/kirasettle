<?php

namespace App\Support;

/**
 * Makes a value safe to put in a CSV that people open in Excel/Sheets.
 *
 * CSV/formula injection: a cell starting with = + - @ (or tab / carriage
 * return) is treated as a FORMULA by spreadsheet apps. A product named
 * "=HYPERLINK("http://evil.example","Click")" would become a live link in the
 * admin's report. Prefixing a single quote makes the app show it as text.
 * Numbers are left alone: "-2.50" is a value, not a formula.
 */
final class CsvCell
{
    public static function safe(string|int|float|null $value): string
    {
        $text = (string) $value;

        if (is_numeric($text)) {
            return $text;
        }

        return preg_match('/^[=+\-@\t\r]/', $text) === 1 ? "'".$text : $text;
    }
}
