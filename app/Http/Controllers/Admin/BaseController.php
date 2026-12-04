<?php

namespace Pterodactyl\Http\Controllers\Admin;

use Illuminate\View\View;
use Pterodactyl\Models\Node;
use Pterodactyl\Models\User;
use Pterodactyl\Models\Backup;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Database;
use Pterodactyl\Models\Allocation;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Services\Helpers\SoftwareVersionService;

class BaseController extends Controller
{
    /**
     * BaseController constructor.
     */
    public function __construct(private SoftwareVersionService $version)
    {
    }

    /**
     * Return the Luminol admin command center overview.
     */
    public function index(): View
    {
        $stats = [
            'servers_total' => Server::query()->count(),
            'servers_suspended' => Server::query()->where('status', Server::STATUS_SUSPENDED)->count(),
            'users_total' => User::query()->count(),
            'users_admins' => User::query()->where('root_admin', true)->count(),
            'users_2fa' => User::query()->where('use_totp', true)->count(),
            'nodes_total' => Node::query()->count(),
            'allocations_total' => Allocation::query()->count(),
            'allocations_assigned' => Allocation::query()->whereNotNull('server_id')->count(),
            'databases_total' => Database::query()->count(),
            'backups_total' => Backup::query()->where('is_successful', true)->count(),
            'memory_total_mb' => (int) Node::query()->sum('memory'),
            'disk_total_mb' => (int) Node::query()->sum('disk'),
        ];

        $recentServers = Server::query()
            ->with(['user', 'node', 'allocation'])
            ->latest('id')
            ->limit(6)
            ->get();

        $recentUsers = User::query()
            ->withCount('servers')
            ->latest('id')
            ->limit(6)
            ->get();

        return view('admin.index', [
            'version' => $this->version,
            'stats' => $stats,
            'recentServers' => $recentServers,
            'recentUsers' => $recentUsers,
        ]);
    }
}
