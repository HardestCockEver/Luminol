import useSWR from 'swr';
import http from '@/api/http';
import { ServerBackup } from '@/api/server/types';
import { rawDataToServerBackup } from '@/api/transformers';
import { ServerContext } from '@/state/server';

export interface SystemBackupMeta {
    enabled: boolean;
    intervalHours: number;
    maxPerServer: number;
    lastBackupAt: Date | null;
    nextBackupAt: Date | null;
    cooldownUntil: Date | null;
    canTrigger: boolean;
}

export interface SystemBackupResponse {
    items: ServerBackup[];
    meta: SystemBackupMeta;
}

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);

    return useSWR<SystemBackupResponse>(
        ['server:system-backups', uuid],
        async () => {
            const { data } = await http.get(`/api/client/servers/${uuid}/backups/system`);
            const rawMeta = data.meta?.system_backup || {};

            return {
                items: (data.data || []).map(rawDataToServerBackup),
                meta: {
                    enabled: Boolean(rawMeta.enabled ?? true),
                    intervalHours: Number(rawMeta.interval_hours || 5),
                    maxPerServer: Number(rawMeta.max_per_server || 6),
                    lastBackupAt: rawMeta.last_backup_at ? new Date(rawMeta.last_backup_at) : null,
                    nextBackupAt: rawMeta.next_backup_at ? new Date(rawMeta.next_backup_at) : null,
                    cooldownUntil: rawMeta.cooldown_until ? new Date(rawMeta.cooldown_until) : null,
                    canTrigger: Boolean(rawMeta.can_trigger),
                },
            };
        },
        {
            refreshInterval: 8000,
        }
    );
};
