import useSWR, { ConfigInterface, responseInterface } from 'swr';
import { ActivityLog, Transformers } from '@definitions/user';
import { AxiosError } from 'axios';
import http, {
    FractalPaginatedResponse,
    PaginatedResult,
    QueryBuilderParams,
    withQueryBuilderParams,
} from '@/api/http';
import { toPaginatedSet } from '@definitions/helpers';
import useFilteredObject from '@/plugins/useFilteredObject';
import { useServerSWRKey } from '@/plugins/useSWRKey';
import { ServerContext } from '@/state/server';

export type ServerActivityLogFilters = QueryBuilderParams<'ip' | 'event' | 'actor', 'timestamp'>;

export interface ActivityActorOption {
    uuid: string;
    username: string;
    isOwner: boolean;
}

export interface ServerActivityLogResult extends PaginatedResult<ActivityLog> {
    hasSubusers: boolean;
    actors: ActivityActorOption[];
}

interface RawActorMeta {
    uuid: string;
    username: string;
    /* eslint-disable camelcase */
    is_owner?: boolean;
    /* eslint-enable camelcase */
}

type ServerActivityResponse = FractalPaginatedResponse & {
    meta: FractalPaginatedResponse['meta'] & {
        /* eslint-disable camelcase */
        has_subusers?: boolean;
        /* eslint-enable camelcase */
        actors?: RawActorMeta[];
    };
};

const useActivityLogs = (
    filters?: ServerActivityLogFilters,
    config?: ConfigInterface<ServerActivityLogResult, AxiosError>
): responseInterface<ServerActivityLogResult, AxiosError> => {
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const key = useServerSWRKey(['activity', useFilteredObject(filters || {})]);

    return useSWR<ServerActivityLogResult>(
        key,
        async () => {
            const { data } = await http.get<ServerActivityResponse>(`/api/client/servers/${uuid}/activity`, {
                params: {
                    ...withQueryBuilderParams(filters),
                    include: ['actor'],
                },
            });

            const paginated = toPaginatedSet(data, Transformers.toActivityLog);
            const rawActors = Array.isArray(data.meta?.actors) ? data.meta.actors : [];

            return {
                ...paginated,
                hasSubusers: Boolean(data.meta?.has_subusers),
                actors: rawActors.map((actor) => ({
                    uuid: actor.uuid,
                    username: actor.username,
                    isOwner: Boolean(actor.is_owner),
                })),
            };
        },
        { revalidateOnMount: false, ...(config || {}) }
    );
};

export { useActivityLogs };
