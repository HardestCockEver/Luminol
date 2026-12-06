import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import styled, { keyframes } from 'styled-components/macro';
import { useAccountNavigationMotion } from '@/components/dashboard/AccountNavigationMotion';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';

interface AccountRoute {
    path: string;
    name: string | undefined;
    exact?: boolean;
}

interface Props {
    routes: AccountRoute[];
    sidebarOpen?: boolean;
}

type NavIconKind = 'account' | 'preferences' | 'api' | 'ssh' | 'activity';

const iconKinds: Record<string, NavIconKind> = {
    '/': 'account',
    '/preferences': 'preferences',
    '/api': 'api',
    '/ssh': 'ssh',
    '/activity': 'activity',
};

const compactLabels: Record<string, string> = {
    '/preferences': 'Preferences',
    '/api': 'API',
    '/ssh': 'SSH Keys',
};

const href = (path: string) => `/account${path === '/' ? '' : path}`;

const ACTIVE_PILL_BG = '#2f2f2f';

const islandFadeIn = keyframes`
    from {
        opacity: 0;
        transform: scale3d(0.96, 0.96, 1);
    }
    to {
        opacity: 1;
        transform: scale3d(1, 1, 1);
    }
`;

const Position = styled.div<{ $sidebarOpen?: boolean; $simpleSidebar?: boolean }>`
    position: fixed;
    z-index: 30;
    right: 12px;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    left: 12px;
    width: min(404px, calc(100% - 24px));
    margin: 0 auto;
    pointer-events: none;
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);

    @media (min-width: 1024px) {
        left: ${(props) => (props.$sidebarOpen ? (props.$simpleSidebar ? '72px' : '244px') : '12px')};
        transition: left 240ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const Island = styled.nav<{ $count: number }>`
    --island-active-bg: ${ACTIVE_PILL_BG};
    position: relative;
    display: grid;
    grid-template-columns: repeat(${(props) => props.$count}, minmax(0, 1fr));
    padding: 4px;
    isolation: isolate;
    pointer-events: auto;
    background: rgba(24, 24, 24, 0.94);
    border: 1px solid var(--luminol-border);
    border-radius: 14px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    animation: ${islandFadeIn} 260ms cubic-bezier(0.22, 1, 0.36, 1) both;

    html[data-luminol-mode='oled'] & {
        --island-active-bg: #1c1c1c;
        background: rgba(6, 6, 6, 0.96);
        border-color: var(--luminol-border);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.8);
    }

    html[data-luminol-mode='light'] & {
        --island-active-bg: #18181b;
        background: rgba(255, 255, 255, 0.94);
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14);
    }

    html[data-luminol-glass='on'] & {
        --island-active-bg: var(--luminol-glass-active, rgba(255, 255, 255, 0.115));
        background: var(--luminol-glass-bg, rgba(32, 32, 32, 0.48));
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow, 0 24px 54px rgba(0, 0, 0, 0.46));
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
        backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
    }

    html[data-luminol-mode='light'][data-luminol-glass='on'] & {
        --island-active-bg: var(--luminol-glass-active, rgba(15, 23, 42, 0.1));
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const Selection = styled.span<{ $index: number; $count: number }>`
    position: absolute;
    z-index: 0;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc((100% - 8px) / ${(props) => props.$count});
    transform: translate3d(${(props) => props.$index * 100}%, 0, 0);
    pointer-events: none;
    backface-visibility: hidden;
    will-change: transform;
    transition: transform 520ms cubic-bezier(0.32, 0.72, 0, 1);

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const SelectionFill = styled.span`
    position: absolute;
    inset: 0;
    background: var(--island-active-bg, ${ACTIVE_PILL_BG});
    border: 1px solid #424242;
    border-radius: 10px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);

    html[data-luminol-mode='oled'] & {
        border-color: #303030;
    }

    html[data-luminol-mode='light'] & {
        border-color: #18181b;
    }

    html[data-luminol-glass='on'] & {
        border: 0;
        box-shadow: none;
    }
`;

const IconStage = styled.span<{ $selected: boolean }>`
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 19px;
    height: 19px;
    flex: none;
    transform: translate3d(0, ${(props) => (props.$selected ? '-0.5px' : '0')}, 0)
        scale(${(props) => (props.$selected ? 1.04 : 1)});
    will-change: transform;
    transition: transform 460ms cubic-bezier(0.32, 0.72, 0, 1);

    svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
    }

    .icon-outline {
        opacity: ${(props) => (props.$selected ? 0 : 1)};
        transition: opacity 280ms ease;
    }

    .icon-filled {
        opacity: ${(props) => (props.$selected ? 1 : 0)};
        clip-path: circle(${(props) => (props.$selected ? '85%' : '0%')} at 50% 50%);
        will-change: clip-path, opacity;
        transition: clip-path 480ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
        transform: none !important;

        .icon-outline,
        .icon-filled {
            transition: none;
            clip-path: none;
        }
    }
`;

const Destination = styled(NavLink)<{ $selected: boolean }>`
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2.5px;
    min-width: 0;
    min-height: 44px;
    padding: 3px 4px;
    color: ${(props) => (props.$selected ? '#ffffff !important' : 'var(--luminol-text-secondary)')};
    background: transparent !important;
    font-size: 10px;
    font-weight: ${(props) => (props.$selected ? 600 : 500)};
    line-height: 13px;
    text-decoration: none;
    border-radius: 10px;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: color 200ms ease, transform 150ms cubic-bezier(0.16, 1, 0.3, 1);

    &:visited {
        color: ${(props) => (props.$selected ? '#ffffff !important' : 'var(--luminol-text-secondary)')};
        background: transparent !important;
    }

    &:hover,
    &:focus,
    &:focus-visible {
        color: ${(props) => (props.$selected ? '#ffffff !important' : 'var(--luminol-text)')};
        background: transparent !important;
        outline: none;
    }

    &:active {
        color: ${(props) => (props.$selected ? '#ffffff !important' : 'var(--luminol-text)')};
        background: transparent !important;
        transform: scale(0.97);
    }

    .full-label {
        display: none;
        color: ${(props) => (props.$selected ? '#ffffff !important' : 'inherit')};
    }

    .compact-label {
        display: inline;
        white-space: nowrap;
        color: ${(props) => (props.$selected ? '#ffffff !important' : 'inherit')};
    }

    html[data-luminol-mode='light'][data-luminol-glass='on'] && {
        color: ${(props) => (props.$selected ? 'var(--luminol-text) !important' : 'var(--luminol-text-secondary)')};

        &:visited,
        &:hover,
        &:focus,
        &:focus-visible,
        &:active,
        .full-label,
        .compact-label {
            color: ${(props) => (props.$selected ? 'var(--luminol-text) !important' : 'inherit')};
        }
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
        transform: none !important;
    }
`;

const DockMorphFillIcon: React.FC<{ kind: NavIconKind; selected: boolean }> = ({ kind, selected }) => {
    const maskId = `lm-dock-mask-${kind}`;
    switch (kind) {
        case 'preferences':
            return (
                <IconStage $selected={selected} aria-hidden={'true'}>
                    <svg className={'icon-outline'} viewBox={'0 0 24 24'} fill={'none'}>
                        <path
                            d={'M4 7h9M17 7h3M4 17h3M11 17h9'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                            strokeLinecap={'round'}
                        />
                        <circle cx={'15'} cy={'7'} r={'2.3'} stroke={'currentColor'} strokeWidth={'1.75'} />
                        <circle cx={'9'} cy={'17'} r={'2.3'} stroke={'currentColor'} strokeWidth={'1.75'} />
                    </svg>
                    <svg className={'icon-filled'} viewBox={'0 0 24 24'} fill={'none'}>
                        <defs>
                            <mask id={maskId} maskUnits={'userSpaceOnUse'} x={'0'} y={'0'} width={'24'} height={'24'}>
                                <rect width={'24'} height={'24'} fill={'#ffffff'} />
                                <path
                                    d={'M6.2 9h5.3M16.8 9h1M6.2 15h1M12.5 15h5.3'}
                                    stroke={'#000000'}
                                    strokeWidth={'2.05'}
                                    strokeLinecap={'round'}
                                />
                                <circle cx={'14.2'} cy={'9'} r={'2'} fill={'#000000'} />
                                <circle cx={'9.8'} cy={'15'} r={'2'} fill={'#000000'} />
                            </mask>
                        </defs>
                        <rect
                            x={'2.5'}
                            y={'3'}
                            width={'19'}
                            height={'18'}
                            rx={'4.4'}
                            fill={'currentColor'}
                            mask={`url(#${maskId})`}
                        />
                    </svg>
                </IconStage>
            );
        case 'api':
            return (
                <IconStage $selected={selected} aria-hidden={'true'}>
                    <svg className={'icon-outline'} viewBox={'0 0 24 24'} fill={'none'}>
                        <rect
                            x={'3'}
                            y={'3.5'}
                            width={'18'}
                            height={'17'}
                            rx={'4'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                        />
                        <path
                            d={'m9.6 9.5-2.5 2.5 2.5 2.5M14.4 9.5l2.5 2.5-2.5 2.5'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                            strokeLinecap={'round'}
                            strokeLinejoin={'round'}
                        />
                    </svg>
                    <svg className={'icon-filled'} viewBox={'0 0 24 24'} fill={'none'}>
                        <defs>
                            <mask id={maskId} maskUnits={'userSpaceOnUse'} x={'0'} y={'0'} width={'24'} height={'24'}>
                                <rect width={'24'} height={'24'} fill={'#ffffff'} />
                                <path
                                    d={'m9.6 9.5-2.5 2.5 2.5 2.5M14.4 9.5l2.5 2.5-2.5 2.5'}
                                    stroke={'#000000'}
                                    strokeWidth={'2.05'}
                                    strokeLinecap={'round'}
                                    strokeLinejoin={'round'}
                                />
                            </mask>
                        </defs>
                        <rect
                            x={'2.5'}
                            y={'3'}
                            width={'19'}
                            height={'18'}
                            rx={'4.4'}
                            fill={'currentColor'}
                            mask={`url(#${maskId})`}
                        />
                    </svg>
                </IconStage>
            );
        case 'ssh':
            return (
                <IconStage $selected={selected} aria-hidden={'true'}>
                    <svg className={'icon-outline'} viewBox={'0 0 24 24'} fill={'none'}>
                        <circle cx={'8'} cy={'15'} r={'4.5'} stroke={'currentColor'} strokeWidth={'1.75'} />
                        <path
                            d={'m11.3 11.7 8.2-8.2M16 7l2.5 2.5M19 4l2.2 2.2'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                            strokeLinecap={'round'}
                            strokeLinejoin={'round'}
                        />
                    </svg>
                    <svg className={'icon-filled'} viewBox={'0 0 24 24'} fill={'none'}>
                        <defs>
                            <mask id={maskId} maskUnits={'userSpaceOnUse'} x={'0'} y={'0'} width={'24'} height={'24'}>
                                <rect width={'24'} height={'24'} fill={'#ffffff'} />
                                <circle cx={'7.5'} cy={'15.5'} r={'1.7'} fill={'#000000'} />
                            </mask>
                        </defs>
                        <g mask={`url(#${maskId})`}>
                            <circle cx={'8'} cy={'15'} r={'5.1'} fill={'currentColor'} />
                            <path
                                d={'m11.3 11.7 8.2-8.2M16 7l2.6 2.6M19 4l2.3 2.3'}
                                stroke={'currentColor'}
                                strokeWidth={'2.35'}
                                strokeLinecap={'round'}
                                strokeLinejoin={'round'}
                            />
                        </g>
                    </svg>
                </IconStage>
            );
        case 'activity':
            return (
                <IconStage $selected={selected} aria-hidden={'true'}>
                    <svg className={'icon-outline'} viewBox={'0 0 24 24'} fill={'none'}>
                        <rect
                            x={'3'}
                            y={'3.5'}
                            width={'18'}
                            height={'17'}
                            rx={'4'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                        />
                        <path
                            d={'M6.5 12h2.5l1.7-3.5 2.6 7 1.7-3.5h2.5'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                            strokeLinecap={'round'}
                            strokeLinejoin={'round'}
                        />
                    </svg>
                    <svg className={'icon-filled'} viewBox={'0 0 24 24'} fill={'none'}>
                        <defs>
                            <mask id={maskId} maskUnits={'userSpaceOnUse'} x={'0'} y={'0'} width={'24'} height={'24'}>
                                <rect width={'24'} height={'24'} fill={'#ffffff'} />
                                <path
                                    d={'M6.5 12h2.5l1.7-3.5 2.6 7 1.7-3.5h2.5'}
                                    stroke={'#000000'}
                                    strokeWidth={'2.05'}
                                    strokeLinecap={'round'}
                                    strokeLinejoin={'round'}
                                />
                            </mask>
                        </defs>
                        <rect
                            x={'2.5'}
                            y={'3'}
                            width={'19'}
                            height={'18'}
                            rx={'4.4'}
                            fill={'currentColor'}
                            mask={`url(#${maskId})`}
                        />
                    </svg>
                </IconStage>
            );
        default:
            return (
                <IconStage $selected={selected} aria-hidden={'true'}>
                    <svg className={'icon-outline'} viewBox={'0 0 24 24'} fill={'none'}>
                        <circle cx={'12'} cy={'12'} r={'9.5'} stroke={'currentColor'} strokeWidth={'1.75'} />
                        <circle cx={'12'} cy={'9.5'} r={'3'} stroke={'currentColor'} strokeWidth={'1.75'} />
                        <path
                            d={'M6.7 19.2c1.2-2.25 3.1-3.45 5.3-3.45s4.1 1.2 5.3 3.45'}
                            stroke={'currentColor'}
                            strokeWidth={'1.75'}
                            strokeLinecap={'round'}
                        />
                    </svg>
                    <svg className={'icon-filled'} viewBox={'0 0 24 24'} fill={'none'}>
                        <defs>
                            <mask id={maskId} maskUnits={'userSpaceOnUse'} x={'0'} y={'0'} width={'24'} height={'24'}>
                                <rect width={'24'} height={'24'} fill={'#ffffff'} />
                                <circle cx={'12'} cy={'9.4'} r={'3.15'} fill={'#000000'} />
                                <path
                                    d={'M6.35 19.65c1.18-2.45 3.18-3.8 5.65-3.8s4.47 1.35 5.65 3.8a9.96 9.96 0 0 1-11.3 0Z'}
                                    fill={'#000000'}
                                />
                            </mask>
                        </defs>
                        <circle cx={'12'} cy={'12'} r={'10'} fill={'currentColor'} mask={`url(#${maskId})`} />
                    </svg>
                </IconStage>
            );
    }
};

const AccountNavigation = ({ routes, sidebarOpen }: Props) => {
    const { pathname } = useLocation();
    const { preferences } = useLuminolPreferences();
    const motion = useAccountNavigationMotion();
    const isSimpleSidebar = preferences.sidebarStyle === 'simple';
    const destinations = routes.filter((route) => !!route.name);
    const currentPath = pathname.replace(/\/+$/, '');
    const [optimisticPath, setOptimisticPath] = useState<string | null>(null);

    useEffect(() => {
        setOptimisticPath(null);
    }, [currentPath]);

    const selectionPath = optimisticPath || motion?.pendingPath || currentPath;
    const activeIndex = destinations.findIndex((route) => {
        const target = href(route.path);
        return route.exact
            ? selectionPath === target
            : selectionPath === target || selectionPath.startsWith(`${target}/`);
    });

    if (!destinations.length) return null;

    return (
        <Position className={'luminol-account-island'} $sidebarOpen={sidebarOpen} $simpleSidebar={isSimpleSidebar}>
            <Island aria-label={'Account navigation'} $count={destinations.length}>
                {activeIndex >= 0 && (
                    <Selection aria-hidden $index={activeIndex} $count={destinations.length}>
                        <SelectionFill />
                    </Selection>
                )}
                {destinations.map((route, index) => {
                    const isSelected = index === activeIndex;
                    const targetHref = href(route.path);
                    return (
                        <Destination
                            key={route.path}
                            to={targetHref}
                            exact={route.exact}
                            aria-label={route.name}
                            data-luminol-ripple='false'
                            $selected={isSelected}
                            onClick={(event) => {
                                if (
                                    event.defaultPrevented ||
                                    event.button !== 0 ||
                                    event.metaKey ||
                                    event.ctrlKey ||
                                    event.shiftKey ||
                                    event.altKey
                                ) {
                                    return;
                                }
                                setOptimisticPath(targetHref);
                                if (!motion) {
                                    return;
                                }
                                event.preventDefault();
                                window.requestAnimationFrame(() => {
                                    motion.navigate(targetHref);
                                });
                            }}
                        >
                            <DockMorphFillIcon kind={iconKinds[route.path] || 'account'} selected={isSelected} />
                            <span className={'full-label'}>{route.name}</span>
                            <span className={'compact-label'}>{compactLabels[route.path] || route.name}</span>
                        </Destination>
                    );
                })}
            </Island>
        </Position>
    );
};

export default AccountNavigation;
