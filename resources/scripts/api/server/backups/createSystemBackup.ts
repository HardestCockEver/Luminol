import http from '@/api/http';
import { ServerBackup } from '@/api/server/types';
import { rawDataToServerBackup } from '@/api/transformers';

export default async (uuid: string, name?: string): Promise<ServerBackup> => {
    const { data } = await http.post(`/api/client/servers/${uuid}/backups/system`, {
        name: name || undefined,
    });

    return rawDataToServerBackup(data);
};
