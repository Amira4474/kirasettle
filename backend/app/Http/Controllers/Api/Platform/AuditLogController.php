<?php

namespace App\Http\Controllers\Api\Platform;

use App\Http\Controllers\Controller;
use App\Http\Resources\Platform\AuditLogResource;
use App\Models\Central\PlatformAuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AuditLogController extends Controller
{
    /** GET /platform/audit-logs?tenant_id=&page= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $entries = PlatformAuditLog::query()
            ->with('admin')
            ->when($request->string('tenant_id')->toString(), fn ($query, $id) => $query->where('tenant_id', $id))
            ->latest('created_at')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return AuditLogResource::collection($entries);
    }
}
