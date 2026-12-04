import React, { useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { ActivityLogFilters, useActivityLogs } from '@/api/account/activity';
import { useFlashKey } from '@/plugins/useFlash';
import PageContentBlock from '@/components/elements/PageContentBlock';
import FlashMessageRender from '@/components/FlashMessageRender';
import PaginationFooter from '@/components/elements/table/PaginationFooter';
import { Activity, Monitor, CircleX } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { ActivityLogSkeletonList } from '@/components/elements/SkeletonShimmer';
import ActivityLogEntry from '@/components/elements/activity/ActivityLogEntry';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import LuminolSelect, { SelectOption } from '@/components/elements/LuminolSelect';
import useLocationHash from '@/plugins/useLocationHash';
import style from '@/components/elements/activity/style.module.css';
import styled from 'styled-components/macro';

const ACCOUNT_EVENT_OPTIONS: SelectOption[] = [
    { value: '', label: 'All Events' },
    { value: 'auth:', label: 'Authentication (All)' },
    { value: 'auth:success', label: 'Sign-in (Password)' },
    { value: 'auth:passkey', label: 'Sign-in (Passkey)' },
    { value: 'auth:fail', label: 'Failed Login' },
    { value: 'auth:checkpoint', label: '2FA Challenge' },
    { value: 'auth:password-reset', label: 'Password Reset' },
    { value: 'user:account.', label: 'Account (Email / Password)' },
    { value: 'user:passkey.', label: 'Passkeys' },
    { value: 'user:two-factor.', label: 'Two-Factor Auth' },
    { value: 'user:api-key.', label: 'API Credentials' },
    { value: 'user:ssh-key.', label: 'SSH Keys' },
];

const ActivityPage = styled(PageContentBlock)`
    max-width: 1040px;
    font-family: var(--luminol-account-font, inherit);

    @media (min-width: 1080px) {
        margin-right: auto;
        margin-left: auto;
    }

    > header {
        margin-bottom: 16px;

        h1 {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            color: var(--luminol-text);
            font-size: 18px;
            font-weight: 600;
            line-height: 26px;
        }

        p {
            margin: 4px 0 0;
            color: var(--luminol-text-muted);
            font-size: 13px;
            line-height: 20px;
        }
    }
`;

const Toolbar = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
`;

const SelectCell = styled.div`
    flex: 1 1 200px;
    min-width: 0;

    @media (min-width: 640px) {
        flex: 0 1 240px;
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
    const { clearAndAddHttpError } = useFlashKey('account');

    const [filters, setFilters] = useState<ActivityLogFilters>({
        page: 1,
        sorts: { timestamp: -1 },
        filters: { ip: hash.ip, event: hash.event },
    });
    const { data, isValidating, error } = useActivityLogs(filters, {
        revalidateOnMount: true,
        revalidateOnFocus: false,
    });

    useEffect(() => {
        setFilters((value) => ({
            ...value,
            page: 1,
            filters: { ip: hash.ip, event: hash.event },
        }));
    }, [hash.ip, hash.event]);

    useEffect(() => {
        clearAndAddHttpError(error);
    }, [error]);

    const activeEvent = String(filters.filters?.event || '');
    const activeIp = String(filters.filters?.ip || '');
    const hasActiveFilter = Boolean(activeEvent || activeIp);

    const eventOptions = useMemo<SelectOption[]>(() => {
        if (!activeEvent || ACCOUNT_EVENT_OPTIONS.some((opt) => opt.value === activeEvent)) {
            return ACCOUNT_EVENT_OPTIONS;
        }
        return [...ACCOUNT_EVENT_OPTIONS, { value: activeEvent, label: activeEvent }];
    }, [activeEvent]);

    const applyFilters = (next: { event?: string; ip?: string }) => {
        const nextHash = buildHashString(next);
        if (location.hash !== nextHash) {
            history.replace({ pathname: location.pathname, hash: nextHash });
        }
        setFilters((value) => ({
            ...value,
            page: 1,
            filters: {
                event: next.event || undefined,
                ip: next.ip || undefined,
            },
        }));
    };

    return (
        <ActivityPage title={'Account Activity Log'}>
            <header>
                <h1>
                    <LuminolIcon icon={Activity} size={19} reducedMotion={'always'} /> Activity
                </h1>
                <p>Recent sign-ins and changes to your account.</p>
            </header>
            <FlashMessageRender byKey={'account'} />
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
                                ip: activeIp || undefined,
                            })
                        }
                    />
                </SelectCell>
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
                        : 'No activity logs available for your account.'}
                </EmptyBox>
            ) : (
                <div className={style.list}>
                    {data.items.map((activity) => (
                        <ActivityLogEntry key={activity.id} activity={activity}>
                            {typeof activity.properties.useragent === 'string' && (
                                <Tooltip content={activity.properties.useragent} placement={'top'}>
                                    <span>
                                        <LuminolIcon icon={Monitor} size={18} />
                                    </span>
                                </Tooltip>
                            )}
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
        </ActivityPage>
    );
};
