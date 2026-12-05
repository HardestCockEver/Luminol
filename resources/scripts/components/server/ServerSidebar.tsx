import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import styled, { css } from 'styled-components/macro';
import {
    Activity,
    Archive,
    CalendarClock,
    CircleUserRound,
    Database,
    ExternalLink,
    Folder,
    LayoutGrid,
    Network,
    Play,
    Rocket,
    RotateCw,
    Server,
    Settings,
    ShieldCheck,
    Skull,
    SlidersHorizontal,
    Square,
    SquareTerminal,
    Users,
    X,
} from 'lucide';
import routes from '@/routers/routes';
import { Dialog } from '@/components/elements/dialog';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import { ServerContext } from '@/state/server';
import { usePermissions } from '@/plugins/usePermissions';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';
import type { IconInput } from '@/components/luminol/types';

interface Props {
    open: boolean;
    isDesktop: boolean;
    onClose: () => void;
    basePath: string;
    serverName: string;
    rootAdmin: boolean;
    internalId?: string | number;
}

type PrimaryPowerMode = 'start' | 'stop' | 'kill';

const routeIcons: Record<string, IconInput> = {
    '/': SquareTerminal,
    '/files': Folder,
    '/databases': Database,
    '/schedules': CalendarClock,
    '/users': Users,
    '/backups': Archive,
    '/network': Network,
    '/startup': Rocket,
    '/settings': Settings,
    '/activity': Activity,
};

const SIDEBAR_GROUPS: Array<{ label: string; paths: string[] }> = [
    {
        label: 'Overview',
        paths: ['/', '/activity'],
    },
    {
        label: 'Inventory',
        paths: ['/files', '/databases', '/backups'],
    },
    {
        label: 'Configuration',
        paths: ['/schedules', '/users', '/network', '/startup', '/settings'],
    },
];

const checkPermission = (permission: string | string[] | null, userPermissions: string[]): boolean => {
    if (!permission) return true;
    if (userPermissions.includes('*')) return true;

    const list = Array.isArray(permission) ? permission : [permission];
    return list.some((perm) => {
        if (perm.endsWith('.*')) {
            const prefix = perm.split('.')[0];
            return userPermissions.some((up) => up.startsWith(prefix));
        }
        return userPermissions.includes(perm);
    });
};

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.4, 0, 0.2, 1)';

const Backdrop = styled.div<{ $open: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 900;
    background: rgba(0, 0, 0, 0.58);
    opacity: ${(props) => (props.$open ? 1 : 0)};
    pointer-events: ${(props) => (props.$open ? 'auto' : 'none')};
    will-change: opacity;
    transition: opacity ${(props) => (props.$open ? `280ms ${EASE_OUT_EXPO}` : `200ms ${EASE_IN_OUT}`)};

    @media (min-width: 1024px) {
        display: none;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-sidebar-bg, rgba(26, 26, 31, 0.58));
        border-right: 0 !important;
        border: 0 !important;
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        box-shadow: ${(props) =>
            props.$open ? 'var(--luminol-glass-sidebar-shadow, 16px 0 44px rgba(0, 0, 0, 0.28))' : 'none'};

        @media (min-width: 1024px) {
            box-shadow: none;
        }
    }
`;

const Aside = styled.aside<{ $open: boolean; $simple: boolean }>`
    position: fixed;
    top: 0;
    left: 0;
    z-index: 910;
    height: 100vh;
    height: 100dvh;
    width: ${(props) => (props.$simple ? '64px' : 'min(272px, 84vw)')};
    background: var(--luminol-sidebar-bg, #171717);
    border-right: 1px solid var(--luminol-border-subtle, #262626);
    box-shadow: ${(props) => (props.$open ? '16px 0 40px rgba(0, 0, 0, 0.32)' : 'none')};
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    -ms-overflow-style: none;

    &::-webkit-scrollbar {
        width: 0 !important;
        height: 0 !important;
        display: none !important;
    }
    contain: layout style;
    backface-visibility: hidden;
    will-change: transform;
    transform: ${(props) => (props.$open ? 'translate3d(0, 0, 0)' : 'translate3d(-102%, 0, 0)')};
    pointer-events: ${(props) => (props.$open ? 'auto' : 'none')};
    transition: ${(props) =>
        props.$open
            ? `transform 320ms ${EASE_OUT_EXPO}, box-shadow 320ms ${EASE_OUT_EXPO}`
            : `transform 220ms ${EASE_IN_OUT}, box-shadow 220ms ${EASE_IN_OUT}`};

    @media (min-width: 1024px) {
        position: sticky;
        top: 3.25rem;
        z-index: 10;
        height: calc(100vh - 3.25rem);
        width: ${(props) => (props.$simple ? '60px' : '232px')};
        flex: none;
        box-shadow: none;
        margin-left: 0;
        opacity: 1;
        transform: none;
        pointer-events: auto;
        border-right-color: var(--luminol-border-subtle, #262626);
        overflow-y: auto;
        will-change: auto;
        transition: width 200ms ${EASE_OUT_EXPO};
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-sidebar-bg, rgba(26, 26, 31, 0.58));
        border-right: 0 !important;
        border: 0 !important;
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        box-shadow: ${(props) =>
            props.$open ? 'var(--luminol-glass-sidebar-shadow, 16px 0 44px rgba(0, 0, 0, 0.28))' : 'none'};

        @media (min-width: 1024px) {
            box-shadow: none;
        }
    }
`;

const Inner = styled.div<{ $open: boolean; $simple: boolean }>`
    width: 100%;
    padding: ${(props) => (props.$simple ? '10px 6px 14px' : '10px 8px 14px')};
    box-sizing: border-box;
    opacity: ${(props) => (props.$open ? 1 : 0.45)};
    transform: ${(props) => (props.$open ? 'translate3d(0, 0, 0)' : 'translate3d(-8px, 0, 0)')};
    transition: ${(props) =>
        props.$open
            ? `transform 340ms ${EASE_OUT_EXPO}, opacity 240ms ease`
            : `transform 180ms ${EASE_IN_OUT}, opacity 140ms ease`};

    @media (min-width: 1024px) {
        width: 100%;
        opacity: 1;
        transform: none;
        transition: padding 200ms ${EASE_OUT_EXPO};
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
        transform: none;
        opacity: 1;
    }
`;

const BrandBar = styled.div<{ $simple?: boolean }>`
    display: flex;
    align-items: center;
    justify-content: ${(props) => (props.$simple ? 'center' : 'space-between')};
    gap: 8px;
    padding: ${(props) => (props.$simple ? '2px 0 10px' : '2px 9px 10px')};
    margin-bottom: 6px;
    border-bottom: 1px solid var(--luminol-border-subtle, #262626);

    html[data-luminol-glass='on'] & {
        border-bottom-color: var(--luminol-glass-divider, rgba(255, 255, 255, 0.07));
    }

    @media (min-width: 1024px) {
        display: none;
    }
`;

const BrandHomeLink = styled(Link)`
    display: inline-flex;
    align-items: center;
    color: var(--luminol-text, #ededed);
    font-size: 15px;
    font-weight: 600;
    line-height: 20px;
    letter-spacing: -0.01em;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
    transition: color 140ms ease;

    &:hover,
    &:focus-visible {
        color: var(--luminol-primary-light);
        outline: none;
    }
`;

const HeaderBlock = styled.div<{ $simple?: boolean }>`
    padding: ${(props) => (props.$simple ? '0 0 9px' : '0 6px 9px')};
    margin-bottom: 6px;
    border-bottom: 1px solid var(--luminol-border-subtle, #262626);

    html[data-luminol-glass='on'] & {
        border-bottom-color: var(--luminol-glass-divider, rgba(255, 255, 255, 0.07));
    }
`;

const CompactServerBadge = styled.div`
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 36px;
    margin: 0 auto;
    border-radius: 8px;
    background: var(--luminol-hover, #222222);
    border: 1px solid var(--luminol-border-subtle, #2c2c2c);
    color: var(--luminol-text-secondary, #d4d4d4);
    user-select: none;

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-hover, rgba(255, 255, 255, 0.075));
        border: 0;
    }
`;

const CompactStatusDot = styled.span<{ $status: string | null }>`
    position: absolute;
    right: -1px;
    bottom: -1px;
    width: 9px;
    height: 9px;
    border-radius: 999px;
    border: 2px solid var(--luminol-sidebar-bg, #171717);
    background: ${(props) =>
        props.$status === 'running'
            ? '#22c55e'
            : props.$status === 'starting' || props.$status === 'stopping'
            ? '#f59e0b'
            : '#737373'};
`;

const TopRow = styled.div`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
`;

const ServerMeta = styled.div`
    flex: 1;
    min-width: 0;
    padding: 0 3px;
`;

const EyebrowRow = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 1px 0 2px;
`;

const StatusDot = styled.span<{ $status: string | null }>`
    width: 6px;
    height: 6px;
    border-radius: 999px;
    flex: none;
    background: ${(props) =>
        props.$status === 'running'
            ? '#22c55e'
            : props.$status === 'starting' || props.$status === 'stopping'
            ? '#f59e0b'
            : '#737373'};
`;

const Eyebrow = styled.span`
    display: block;
    font-size: 11px;
    font-weight: 500;
    line-height: 15px;
    color: var(--luminol-text-muted, #6e6e6e);
    user-select: none;
`;

const ServerTitle = styled.p`
    margin: 2px 0 0;
    color: var(--luminol-text, #ededed);
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const CloseButton = styled.button`
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    color: var(--luminol-text-secondary, #a3a3a3);
    background: transparent;
    border: 0;
    border-radius: 6px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text, #ededed);
        background: var(--luminol-hover, #222222);
        outline: none;
    }

    @media (min-width: 1024px) {
        display: none;
    }
`;

const PowerRow = styled.div<{ $simple?: boolean }>`
    display: grid;
    grid-auto-flow: ${(props) => (props.$simple ? 'row' : 'column')};
    grid-auto-columns: 1fr;
    gap: 4px;
    margin: ${(props) => (props.$simple ? '6px auto 0' : '7px 0 0')};
    width: ${(props) => (props.$simple ? '40px' : 'auto')};
`;

const PowerIconButton = styled.button<{ $tone: 'start' | 'stop' | 'kill' | 'restart' }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, color 140ms ease, transform 110ms ease, opacity 140ms ease;

    ${(props) =>
        props.$tone === 'start'
            ? css`
                  background: rgba(var(--luminol-primary-rgb), 0.16);
                  color: var(--luminol-primary);

                  &:hover:not(:disabled) {
                      background: rgba(var(--luminol-primary-rgb), 0.25);
                      color: var(--luminol-primary);
                  }
              `
            : props.$tone === 'stop'
            ? css`
                  background: var(--luminol-danger-bg, rgba(244, 63, 94, 0.14));
                  color: var(--luminol-danger-text, #f87171);

                  &:hover:not(:disabled) {
                      background: rgba(244, 63, 94, 0.22);
                      color: var(--luminol-danger-text, #fecdd3);
                  }
              `
            : props.$tone === 'kill'
            ? css`
                  background: rgba(244, 63, 94, 0.22);
                  color: var(--luminol-danger-text, #fda4af);

                  &:hover:not(:disabled) {
                      background: rgba(244, 63, 94, 0.32);
                      color: var(--luminol-danger-text, #ffffff);
                  }
              `
            : css`
                  background: var(--luminol-hover, #232323);
                  color: var(--luminol-text-secondary, #d4d4d4);

                  &:hover:not(:disabled) {
                      background: var(--luminol-border-subtle, #2c2c2c);
                      color: var(--luminol-text, #ffffff);
                  }
              `}

    &:active:not(:disabled) {
        transform: scale(0.96);
    }

    &:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.5);
        outline-offset: 1px;
    }

    &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
`;

const NavList = styled.nav`
    display: flex;
    flex-direction: column;
`;

const GroupSection = styled.div<{ $simple?: boolean }>`
    display: flex;
    flex-direction: column;
    gap: ${(props) => (props.$simple ? '3px' : '1px')};

    & + & {
        margin-top: 8px;
        ${(props) =>
            props.$simple &&
            css`
                padding-top: 8px;
                border-top: 1px solid var(--luminol-border-subtle, #262626);
            `}
    }
`;

const GroupLabel = styled.span`
    display: block;
    padding: 2px 9px 3px;
    font-size: 11px;
    font-weight: 500;
    line-height: 15px;
    color: var(--luminol-text-muted, #6e6e6e);
    user-select: none;
`;

const linkStyles = css<{ $simple?: boolean }>`
    position: relative;
    display: flex;
    align-items: center;
    justify-content: ${(props) => (props.$simple ? 'center' : 'flex-start')};
    gap: ${(props) => (props.$simple ? '0' : '8px')};
    height: ${(props) => (props.$simple ? '36px' : '31px')};
    width: ${(props) => (props.$simple ? '40px' : '100%')};
    margin: ${(props) => (props.$simple ? '0 auto' : '0')};
    padding: ${(props) => (props.$simple ? '0' : '0 9px')};
    border-radius: ${(props) => (props.$simple ? '8px' : '6px')};
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 500;
    line-height: 18px;
    color: var(--luminol-text-secondary, #a3a3a3);
    text-decoration: none;
    box-sizing: border-box;
    transition: background-color 140ms ease, color 140ms ease;

    svg {
        flex: none;
        color: var(--luminol-text-muted, #8a8a8a);
        transition: color 140ms ease;
    }

    &:hover {
        background: var(--luminol-hover, #1f1f1f);
        color: var(--luminol-text, #ededed);

        svg {
            color: var(--luminol-text-secondary, #d4d4d4);
        }
    }

    html[data-luminol-glass='on'] &:hover {
        background: var(--luminol-glass-hover, rgba(255, 255, 255, 0.075));
    }

    &:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.5);
        outline-offset: -2px;
    }

    &.active {
        background: var(--luminol-hover, #232323);
        color: var(--luminol-text, #ffffff);

        html[data-luminol-glass='on'] & {
            background: var(--luminol-glass-active, rgba(255, 255, 255, 0.115));
        }

        svg {
            color: var(--luminol-primary);
        }

        &::before {
            content: '';
            position: absolute;
            left: ${(props) => (props.$simple ? '-4px' : '0')};
            top: ${(props) => (props.$simple ? '8px' : '6px')};
            bottom: ${(props) => (props.$simple ? '8px' : '6px')};
            width: 2px;
            border-radius: 2px;
            background: var(--luminol-primary);
        }
    }
`;

const ItemNavLink = styled(NavLink)<{ $simple?: boolean }>`
    ${linkStyles};
`;

const AdminAnchor = styled.a<{ $simple?: boolean }>`
    ${linkStyles};
`;

const ItemLabel = styled.span`
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const buildTarget = (basePath: string, routePath: string): string => {
    if (routePath === '/') {
        return basePath;
    }

    return `${basePath.replace(/\/*$/, '')}/${routePath.replace(/^\/+/, '')}`;
};

const ServerSidebar = ({ open, isDesktop, onClose, basePath, serverName, rootAdmin, internalId }: Props) => {
    const [confirmKillOpen, setConfirmKillOpen] = useState(false);
    const { preferences } = useLuminolPreferences();
    const isSimple = preferences.sidebarStyle === 'simple';

    const status = ServerContext.useStoreState((state) => state.status.value);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const inConflictState = ServerContext.useStoreState((state) => state.server.inConflictState);
    const userPermissions = ServerContext.useStoreState((state) => state.server.permissions);
    const [canStart, canStop, canRestart] = usePermissions(['control.start', 'control.stop', 'control.restart']);

    useEffect(() => {
        if (status === 'offline') {
            setConfirmKillOpen(false);
        }
    }, [status]);

    useEffect(() => {
        if (isDesktop || !open) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isDesktop, open, onClose]);

    const primaryMode: PrimaryPowerMode =
        status === 'stopping' ? 'kill' : status === 'running' || status === 'starting' ? 'stop' : 'start';

    const primaryIcon: IconInput = primaryMode === 'kill' ? Skull : primaryMode === 'stop' ? Square : Play;
    const primaryLabel = primaryMode === 'kill' ? 'Kill' : primaryMode === 'stop' ? 'Stop' : 'Start';
    const showPrimaryPower = canStart || canStop;
    const primaryDisabled =
        !instance ||
        inConflictState ||
        !status ||
        (primaryMode === 'start' ? !canStart || status !== 'offline' : !canStop);

    const restartDisabled = !instance || inConflictState || !status || !canRestart;

    const handlePrimaryPower = () => {
        if (!instance) return;
        if (primaryMode === 'kill') {
            setConfirmKillOpen(true);
            return;
        }
        instance.send('set state', primaryMode);
    };

    const handleConfirmKill = () => {
        setConfirmKillOpen(false);
        if (instance) {
            instance.send('set state', 'kill');
        }
    };

    const handleRestart = () => {
        if (instance) {
            instance.send('set state', 'restart');
        }
    };

    const groupedSections = useMemo(() => {
        const namedRoutes = routes.server.filter(
            (route) => Boolean(route.name) && checkPermission(route.permission, userPermissions)
        );
        const byPath = new Map(namedRoutes.map((route) => [route.path, route]));
        const assigned = new Set<string>();

        const sections = SIDEBAR_GROUPS.map((group) => {
            const matched = group.paths
                .map((p) => {
                    const found = byPath.get(p);
                    if (found) assigned.add(p);
                    return found;
                })
                .filter((r): r is NonNullable<typeof r> => Boolean(r));

            return { label: group.label, items: matched };
        }).filter((section) => section.items.length > 0);

        const extras = namedRoutes.filter((route) => !assigned.has(route.path));
        if (extras.length > 0) {
            sections.push({ label: 'More', items: extras });
        }

        return sections;
    }, [userPermissions]);

    return (
        <>
            <Dialog.Confirm
                open={confirmKillOpen}
                hideCloseIcon
                onClose={() => setConfirmKillOpen(false)}
                title={'Forcibly Stop Process'}
                confirm={'Kill'}
                onConfirmed={handleConfirmKill}
            >
                Forcibly stopping a server can lead to data corruption.
            </Dialog.Confirm>
            <Backdrop $open={open} onClick={onClose} aria-hidden={'true'} />
            <Aside
                id={'server-sidebar'}
                $open={open}
                $simple={isSimple}
                aria-hidden={!open}
                aria-label={'Server navigation'}
            >
                <Inner $open={open} $simple={isSimple}>
                    <BrandBar $simple={isSimple}>
                        {!isSimple && (
                            <BrandHomeLink to={'/'} onClick={!isDesktop ? onClose : undefined}>
                                Luminol
                            </BrandHomeLink>
                        )}
                        <CloseButton
                            type={'button'}
                            aria-label={'Close server navigation'}
                            onClick={onClose}
                            data-luminol-ripple='false'
                        >
                            <LuminolIcon icon={X} size={16} reducedMotion={'always'} />
                        </CloseButton>
                    </BrandBar>
                    <HeaderBlock $simple={isSimple}>
                        {isSimple ? (
                            <Tooltip placement={'right'} content={`${serverName || 'Server'} (${status || 'offline'})`}>
                                <CompactServerBadge aria-label={serverName || 'Server'}>
                                    <LuminolIcon icon={Server} size={16} reducedMotion={'always'} />
                                    <CompactStatusDot $status={status} />
                                </CompactServerBadge>
                            </Tooltip>
                        ) : (
                            <TopRow>
                                <ServerMeta>
                                    <EyebrowRow>
                                        <StatusDot $status={status} />
                                        <Eyebrow>Server</Eyebrow>
                                    </EyebrowRow>
                                    <ServerTitle title={serverName}>{serverName}</ServerTitle>
                                </ServerMeta>
                            </TopRow>
                        )}
                        {(showPrimaryPower || canRestart) && (
                            <PowerRow $simple={isSimple} role={'group'} aria-label={'Server power controls'}>
                                {showPrimaryPower && (
                                    <Tooltip placement={'right'} content={primaryLabel} disabled={!isSimple}>
                                        <PowerIconButton
                                            type={'button'}
                                            $tone={primaryMode}
                                            title={!isSimple ? primaryLabel : undefined}
                                            aria-label={primaryLabel}
                                            disabled={primaryDisabled}
                                            data-luminol-ripple='false'
                                            onClick={handlePrimaryPower}
                                        >
                                            <LuminolIcon icon={primaryIcon} size={15} />
                                        </PowerIconButton>
                                    </Tooltip>
                                )}
                                {canRestart && (
                                    <Tooltip placement={'right'} content={'Restart'} disabled={!isSimple}>
                                        <PowerIconButton
                                            type={'button'}
                                            $tone={'restart'}
                                            title={!isSimple ? 'Restart' : undefined}
                                            aria-label={'Restart'}
                                            disabled={restartDisabled}
                                            data-luminol-ripple='false'
                                            onClick={handleRestart}
                                        >
                                            <LuminolIcon icon={RotateCw} size={15} reducedMotion={'always'} />
                                        </PowerIconButton>
                                    </Tooltip>
                                )}
                            </PowerRow>
                        )}
                    </HeaderBlock>
                    <NavList>
                        {groupedSections.map((section) => (
                            <GroupSection key={section.label} $simple={isSimple}>
                                {!isSimple && <GroupLabel>{section.label}</GroupLabel>}
                                {section.items.map((route) => {
                                    const icon = routeIcons[route.path] || Server;
                                    return (
                                        <Tooltip
                                            key={route.path}
                                            placement={'right'}
                                            content={route.name}
                                            disabled={!isSimple}
                                        >
                                            <ItemNavLink
                                                to={buildTarget(basePath, route.path)}
                                                exact={route.exact}
                                                $simple={isSimple}
                                                aria-label={route.name}
                                                onClick={!isDesktop ? onClose : undefined}
                                            >
                                                <LuminolIcon
                                                    icon={icon}
                                                    size={isSimple ? 17 : 16}
                                                    reducedMotion={'always'}
                                                />
                                                {!isSimple && <ItemLabel>{route.name}</ItemLabel>}
                                            </ItemNavLink>
                                        </Tooltip>
                                    );
                                })}
                            </GroupSection>
                        ))}
                        <GroupSection $simple={isSimple}>
                            {!isSimple && <GroupLabel>Workspace</GroupLabel>}
                            <Tooltip placement={'right'} content={'All Servers'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/'}
                                    exact
                                    $simple={isSimple}
                                    aria-label={'All Servers'}
                                    onClick={!isDesktop ? onClose : undefined}
                                >
                                    <LuminolIcon icon={LayoutGrid} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>All Servers</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'Account'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account'}
                                    exact
                                    $simple={isSimple}
                                    aria-label={'Account'}
                                    onClick={!isDesktop ? onClose : undefined}
                                >
                                    <LuminolIcon
                                        icon={CircleUserRound}
                                        size={isSimple ? 17 : 16}
                                        reducedMotion={'always'}
                                    />
                                    {!isSimple && <ItemLabel>Account</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'Preferences'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account/preferences'}
                                    $simple={isSimple}
                                    aria-label={'Preferences'}
                                    onClick={!isDesktop ? onClose : undefined}
                                >
                                    <LuminolIcon
                                        icon={SlidersHorizontal}
                                        size={isSimple ? 17 : 16}
                                        reducedMotion={'always'}
                                    />
                                    {!isSimple && <ItemLabel>Preferences</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                        </GroupSection>
                        {rootAdmin && internalId !== undefined && (
                            <GroupSection $simple={isSimple}>
                                {!isSimple && <GroupLabel>Admin</GroupLabel>}
                                <Tooltip placement={'right'} content={'Admin view'} disabled={!isSimple}>
                                    <AdminAnchor
                                        href={`/admin/servers/view/${internalId}`}
                                        target={'_blank'}
                                        rel={'noreferrer'}
                                        $simple={isSimple}
                                        aria-label={'Admin view'}
                                    >
                                        <LuminolIcon
                                            icon={ShieldCheck}
                                            size={isSimple ? 17 : 16}
                                            reducedMotion={'always'}
                                        />
                                        {!isSimple && (
                                            <>
                                                <ItemLabel>Admin view</ItemLabel>
                                                <LuminolIcon icon={ExternalLink} size={13} reducedMotion={'always'} />
                                            </>
                                        )}
                                    </AdminAnchor>
                                </Tooltip>
                            </GroupSection>
                        )}
                    </NavList>
                </Inner>
            </Aside>
        </>
    );
};

export default ServerSidebar;
