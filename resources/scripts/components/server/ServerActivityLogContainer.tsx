import React, { useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import styled from 'styled-components/macro';
import { ActivityActorOption, ServerActivityLogFilters, useActivityLogs } from '@/api/server/activity';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { useFlashKey } from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import { ActivityLogSkeletonList } from '@/components/elements/SkeletonShimmer';
import ActivityLogEntry from '@/components/elements/activity/ActivityLogEntry';
import PaginationFooter from '@/components/elements/table/PaginationFooter';
import LuminolSelect, { SelectOption } from '@/components/elements/LuminolSelect';
import { CircleX } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import useLocationHash from '@/plugins/useLocationHash';
import style from '@/components/elements/activity/style.module.css';

const SERVER_EVENT_OPTIONS: SelectOption[] = [
    { value: '', label: 'All Events' },
    { value: 'server:power.', label: 'Power' },
    { value: 'server:console.', label: 'Console' },
    { value: 'server:file.', label: 'File Manager' },
    { value: 'server:sftp.', label: 'SFTP' },
    { value: 'server:backup.', label: 'Backups' },
    { value: 'server:database.', label: 'Databases' },
    { value: 'server:schedule.', label: 'Schedules' },
    { value: 'server:task.', label: 'Schedule Tasks' },
    { value: 'server:allocation.', label: 'Network' },
    { value: 'server:startup.', label: 'Startup' },
    { value: 'server:settings.', label: 'Settings' },
    { value: 'server:subuser.', label: 'Subusers' },
    { value: 'server:reinstall', label: 'Reinstall' },
];

const Toolbar = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
`;

const SelectCell = styled.div`
    flex: 1 1 168px;
    min-width: 0;

    @media (min-width: 640px) {
        flex: 0 1 220px;
    }
`;

const ClearButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 38px;
    padding: 0 12px;
    margin-left: auto;
    background: var(--luminol-control, #1f1f1f);
    border: 1px solid var(--luminol-border, #2e2e2e);
    border-radius: 8px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 140ms ease, border-color 140ms ease, background-color 140ms ease;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text, #ededed);
        border-color: rgba(var(--luminol-primary-rgb), 0.55);
        background: var(--luminol-hover, #262626);
        outline: none;
    }
`;

const EmptyBox = styled.div`
    padding: 28px 16px;
    text-align: center;
    font-size: 13px;
    color: var(--luminol-text-muted, #737373);
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border, #2e2e2e);
    border-radius: 10px;
`;

const buildHashString = (params: Record<string, string | undefined>): string => {
    const pairs = Object.entries(params).filter(([, v]) => Boolean(v && v.trim()));
    if (!pairs.length) return '';
    return `#${pairs.map(([k, v]) => `${k}=${v}`).join('&')}`;
};

export default () => {
    const { hash } = useLocationHash();
    const history = useHistory();
    const location = useLocation();
    const { clearAndAddHttpError } = useFlashKey('server:activity');

    const [filters, setFilters] = useState<ServerActivityLogFilters>({
        page: 1,
        sorts: { timestamp: -1 },
        filters: { ip: hash.ip, event: hash.event, actor: hash.actor },
    });
    const [subuserMeta, setSubuserMeta] = useState<{ hasSubusers: boolean; actors: ActivityActorOption[] }>({
        hasSubusers: false,
        actors: [],
    });

    const { data, isValidating, error } = useActivityLogs(filters, {
        revalidateOnMount: true,
        revalidateOnFocus: false,
    });

    useEffect(() => {
        if (!data) return;
        setSubuserMeta({
            hasSubusers: data.hasSubusers,
            actors: data.actors,
        });
    }, [data]);

    useEffect(() => {
        setFilters((value) => ({
            ...value,
            page: 1,
            filters: { ip: hash.ip, event: hash.event, actor: hash.actor },
        }));
    }, [hash.ip, hash.event, hash.actor]);

    useEffect(() => {
        clearAndAddHttpError(error);
    }, [error]);

    const activeEvent = String(filters.filters?.event || '');
    const activeActor = String(filters.filters?.actor || '');
    const activeIp = String(filters.filters?.ip || '');
    const hasActiveFilter = Boolean(activeEvent || activeActor || activeIp);

    const eventOptions = useMemo<SelectOption[]>(() => {
        if (!activeEvent || SERVER_EVENT_OPTIONS.some((opt) => opt.value === activeEvent)) {
            return SERVER_EVENT_OPTIONS;
        }
        return [...SERVER_EVENT_OPTIONS, { value: activeEvent, label: activeEvent }];
    }, [activeEvent]);

    const actorOptions = useMemo<SelectOption[]>(() => {
        const list: SelectOption[] = [{ value: '', label: 'All Users' }];
        for (const actor of subuserMeta.actors) {
            list.push({
                value: actor.uuid,
                label: actor.isOwner ? `${actor.username} (Owner)` : actor.username,
            });
        }
        list.push({ value: '__system__', label: 'System' });
        if (activeActor && !list.some((opt) => opt.value === activeActor)) {
            list.push({ value: activeActor, label: activeActor });
        }
        return list;
    }, [subuserMeta.actors, activeActor]);

    const applyFilters = (next: { event?: string; actor?: string; ip?: string }) => {
        const nextHash = buildHashString(next);
        if (location.hash !== nextHash) {
            history.replace({ pathname: location.pathname, hash: nextHash });
        }
        setFilters((value) => ({
            ...value,
            page: 1,
            filters: {
                event: next.event || undefined,
                actor: next.actor || undefined,
                ip: next.ip || undefined,
            },
        }));
    };

    return (
        <ServerContentBlock title={'Activity Log'}>
            <FlashMessageRender byKey={'server:activity'} />
            <Toolbar>
                <SelectCell>
                    <LuminolSelect
                        value={activeEvent}
                        options={eventOptions}
                        searchable
                        ariaLabel={'Filter by event'}
                        placeholder={'All Events'}
                        onChange={(nextEvent) =>
                            applyFilters({
                                event: nextEvent || undefined,
                                actor: activeActor || undefined,
                                ip: activeIp || undefined,
                            })
                        }
                    />
                </SelectCell>
                {subuserMeta.hasSubusers && (
                    <SelectCell>
                        <LuminolSelect
                            value={activeActor}
                            options={actorOptions}
                            searchable
                            ariaLabel={'Filter by user'}
                            placeholder={'All Users'}
                            onChange={(nextActor) =>
                                applyFilters({
                                    event: activeEvent || undefined,
                                    actor: nextActor || undefined,
                                    ip: activeIp || undefined,
                                })
                            }
                        />
                    </SelectCell>
                )}
                {hasActiveFilter && (
                    <ClearButton type={'button'} data-luminol-ripple='false' onClick={() => applyFilters({})}>
                        <LuminolIcon icon={CircleX} size={15} reducedMotion={'always'} />
                        <span>Clear</span>
                    </ClearButton>
                )}
            </Toolbar>
            {!data && isValidating ? (
                <ActivityLogSkeletonList count={6} />
            ) : !data?.items.length ? (
                <EmptyBox>
                    {hasActiveFilter
                        ? 'No activity logs match the selected filter.'
                        : 'No activity logs available for this server.'}
                </EmptyBox>
            ) : (
                <div className={style.list}>
                    {data.items.map((activity) => (
                        <ActivityLogEntry key={activity.id} activity={activity}>
                            <span />
                        </ActivityLogEntry>
                    ))}
                </div>
            )}
            {data && (
                <PaginationFooter
                    pagination={data.pagination}
                    onPageSelect={(page) => setFilters((value) => ({ ...value, page }))}
                />
            )}
        </ServerContentBlock>
    );
};
