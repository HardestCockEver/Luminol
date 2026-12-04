<?php

namespace Pterodactyl\Services\Backups;

use Ramsey\Uuid\Uuid;
use Carbon\CarbonImmutable;
use Pterodactyl\Models\Backup;
use Pterodactyl\Models\Server;
use Illuminate\Database\ConnectionInterface;
use Pterodactyl\Repositories\Eloquent\BackupRepository;
use Pterodactyl\Repositories\Wings\DaemonBackupRepository;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class InitiateSystemBackupService
{
    public function __construct(
        private BackupRepository $repository,
        private ConnectionInterface $connection,
        private DaemonBackupRepository $daemonBackupRepository,
        private DeleteBackupService $deleteBackupService,
    ) {
    }

    /**
     * Initiates an automated or manual System Backup stored in the dedicated MinIO S3 bucket.
     *
     * @throws \Throwable
     */
    public function handle(Server $server, ?string $name = null): Backup
    {
        $hasPending = $server->backups()
            ->where('is_system', true)
            ->whereNull('completed_at')
            ->exists();

        if ($hasPending) {
            throw new ConflictHttpException('A system backup is already in progress for this server.');
        }

        $maxPerServer = max(1, (int) config('backups.system_backup.max_per_server', 6));
        $successfulSystemBackups = $server->backups()
            ->where('is_system', true)
            ->where('is_successful', true)
            ->whereNotNull('completed_at')
            ->orderBy('created_at', 'asc')
            ->get();

        if ($successfulSystemBackups->count() >= $maxPerServer) {
            $toPruneCount = $successfulSystemBackups->count() - $maxPerServer + 1;
            $candidates = $successfulSystemBackups->where('is_locked', false)->take($toPruneCount);

            foreach ($candidates as $oldBackup) {
                try {
                    $this->deleteBackupService->handle($oldBackup);
                } catch (\Throwable $e) {
                    report($e);
                }
            }
        }

        return $this->connection->transaction(function () use ($server, $name) {
            /** @var Backup $backup */
            $backup = $this->repository->create([
                'server_id' => $server->id,
                'uuid' => Uuid::uuid4()->toString(),
                'name' => trim((string) $name) ?: sprintf('System Snapshot • %s', CarbonImmutable::now()->format('Y-m-d H:i')),
                'ignored_files' => [],
                'disk' => Backup::ADAPTER_AWS_S3,
                'is_locked' => false,
                'is_system' => true,
            ], true, true);

            $this->daemonBackupRepository
                ->setServer($server)
                ->setBackupAdapter(Backup::ADAPTER_AWS_S3)
                ->backup($backup);

            return $backup;
        });
    }
}
