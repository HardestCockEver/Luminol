<?php

namespace Pterodactyl\Console\Commands\Maintenance;

use Carbon\CarbonImmutable;
use Pterodactyl\Models\Server;
use Illuminate\Console\Command;
use Pterodactyl\Services\Backups\InitiateSystemBackupService;

class RunSystemBackupsCommand extends Command
{
    protected $signature = 'p:backups:run-system {--force : Trigger system backups regardless of the 5-hour window}';

    protected $description = 'Automatically backs up all eligible servers every 5 hours to MinIO S3.';

    public function __construct(private InitiateSystemBackupService $systemBackupService)
    {
        parent::__construct();
    }

    public function handle(): int
    {
        if (!config('backups.system_backup.enabled', true)) {
            $this->info('Automatic system backups are disabled.');

            return self::SUCCESS;
        }

        $intervalHours = max(1, (int) config('backups.system_backup.interval_hours', 5));
        $cutoff = CarbonImmutable::now()->subHours($intervalHours);
        $force = (bool) $this->option('force');

        $servers = Server::query()
            ->with(['node', 'transfer'])
            ->whereNull('status')
            ->get();

        $triggered = 0;

        foreach ($servers as $server) {
            if (!is_null($server->transfer) || $server->node->isUnderMaintenance() || !$server->isInstalled()) {
                continue;
            }

            $inProgress = $server->backups()
                ->where('is_system', true)
                ->whereNull('completed_at')
                ->exists();

            if ($inProgress) {
                continue;
            }

            if (!$force) {
                $recentSuccess = $server->backups()
                    ->where('is_system', true)
                    ->where('is_successful', true)
                    ->where('created_at', '>', $cutoff)
                    ->exists();

                if ($recentSuccess) {
                    continue;
                }

                // Avoid hammering a broken node every 10 minutes if the last attempt just failed.
                $recentFailure = $server->backups()
                    ->where('is_system', true)
                    ->where('is_successful', false)
                    ->whereNotNull('completed_at')
                    ->where('created_at', '>', CarbonImmutable::now()->subMinutes(30))
                    ->exists();

                if ($recentFailure) {
                    continue;
                }
            }

            try {
                $this->systemBackupService->handle($server);
                ++$triggered;
                $this->info("Initiated system S3 backup for server [{$server->uuid}] ({$server->name}).");
            } catch (\Throwable $exception) {
                report($exception);
                $this->error("Failed initiating system backup for [{$server->uuid}]: {$exception->getMessage()}");
            }
        }

        $this->info("System backup check completed ({$triggered} initiated).");

        return self::SUCCESS;
    }
}
