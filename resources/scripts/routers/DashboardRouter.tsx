import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Route, Switch } from 'react-router-dom';
import type { Location } from 'history';
import NavigationBar from '@/components/NavigationBar';
import AppSidebar from '@/components/AppSidebar';
import DashboardContainer from '@/components/dashboard/DashboardContainer';
import LuminolAssistant from '@/components/dashboard/LuminolAssistant';
import { NotFound } from '@/components/elements/ScreenBlock';
import TransitionRouter from '@/TransitionRouter';
import AccountNavigation from '@/components/dashboard/AccountNavigation';
import styled from 'styled-components/macro';
import { useLocation } from 'react-router';
import Spinner from '@/components/elements/Spinner';
import routes from '@/routers/routes';
import '@fontsource-variable/geist/wght.css';
import useMediaQuery from '@/plugins/useMediaQuery';
import { AccountAppearanceContext, AccountOverlayStyles } from '@/components/dashboard/AccountAppearance';
import { AccountMotionScene, AccountNavigationMotion } from '@/components/dashboard/AccountNavigationMotion';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';

const AI_DOUBLE_TAP_MS = 800;
const AI_TAP_MAX_DISTANCE_PX = 80;
const AI_STAGE_TRANSITION_MS = 480;

const StageBackdrop = styled.div<{ $active: boolean }>`
    min-height: 100vh;
    background: ${(props) => (props.$active ? '#060609' : 'var(--luminol-background)')};
`;

const MainStageSurface = styled.div<{ $active: boolean; $shrunk: boolean; $scrollY: number; $optimize: boolean }>`
    min-height: 100vh;
    background: var(--luminol-background);

    ${(props) =>
        props.$active &&
        (props.$optimize
            ? `
        transform-origin: 50% calc(50vh + ${props.$scrollY}px);
        transform: ${props.$shrunk ? 'scale3d(0.95, 0.95, 1)' : 'scale3d(1, 1, 1)'};
        border-radius: ${props.$shrunk ? '18px' : '0px'};
        overflow: hidden;
        opacity: ${props.$shrunk ? 0.55 : 1};
        pointer-events: ${props.$shrunk ? 'none' : 'auto'};
        user-select: ${props.$shrunk ? 'none' : 'auto'};
        transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease;
        will-change: transform, opacity;
    `
            : `
        transform-origin: 50% calc(50vh + ${props.$scrollY}px);
        transform: ${props.$shrunk ? 'scale3d(0.935, 0.935, 1)' : 'scale3d(1, 1, 1)'};
        border-radius: ${props.$shrunk ? '22px' : '0px'};
        overflow: hidden;
        filter: ${props.$shrunk ? 'brightness(0.6) saturate(0.92)' : 'brightness(1) saturate(1)'};
        box-shadow: ${
            props.$shrunk
                ? '0 0 0 1px rgba(255, 255, 255, 0.09), 0 32px 88px rgba(0, 0, 0, 0.85)'
                : '0 0 0 0px rgba(255, 255, 255, 0), 0 0 0 rgba(0, 0, 0, 0)'
        };
        pointer-events: ${props.$shrunk ? 'none' : 'auto'};
        user-select: ${props.$shrunk ? 'none' : 'auto'};
        transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1),
            border-radius 460ms cubic-bezier(0.22, 1, 0.36, 1),
            filter 420ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 460ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform, filter;
    `)}
`;

const Shell = styled.div`
    display: flex;
    align-items: flex-start;
    min-height: calc(100vh - 3.25rem);
`;

const AccountContent = styled.div<{ $withIsland: boolean }>`
    flex: 1;
    min-width: 0;
    min-height: calc(100vh - 3.25rem);
    position: relative;
    /* The fixed island must not cover the last form action or pagination when scrolled down. */
    padding-bottom: ${(props) => (props.$withIsland ? 'calc(84px + env(safe-area-inset-bottom, 0px))' : '0')};

    ${(props) =>
        props.$withIsland &&
        `
        --luminol-account-font: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
        font-family: var(--luminol-account-font);

        p, label, input, textarea, select, button, .ant-btn, .ant-input,
        .ant-typography, .ant-card, .ant-alert, .ant-select {
            font-family: var(--luminol-account-font);
        }

        .ant-card, .ant-btn, .ant-btn-primary {
            box-shadow: none;
            backdrop-filter: none;
            -webkit-backdrop-filter: none;
        }
    `}
`;

export default () => {
    const location = useLocation();
    const { preferences } = useLuminolPreferences();
    const isDashboard = location.pathname === '/';
    const isAccount = /^\/account(?:\/|$)/.test(location.pathname);

    const isDesktop = useMediaQuery('(min-width: 1024px)');
    const [mobileOpen, setMobileOpen] = useState(false);

    const [aiOpen, setAiOpen] = useState(false);
    const [stageActive, setStageActive] = useState(false);
    const [stageShrunk, setStageShrunk] = useState(false);
    const [stageScrollY, setStageScrollY] = useState(0);
    const lastEmptyTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

    useEffect(() => {
        setMobileOpen(false);
        if (location.pathname !== '/') {
            setAiOpen(false);
        }
    }, [location.pathname]);

    useEffect(() => {
        let raf1 = 0;
        let raf2 = 0;
        let settleTimer = 0;

        if (aiOpen && isDashboard) {
            setStageScrollY(window.scrollY || 0);
            setStageActive(true);
            document.documentElement.style.overflow = 'hidden';
            raf1 = window.requestAnimationFrame(() => {
                raf2 = window.requestAnimationFrame(() => {
                    setStageShrunk(true);
                });
            });
        } else {
            setStageShrunk(false);
            document.documentElement.style.overflow = '';
            settleTimer = window.setTimeout(() => {
                setStageActive(false);
            }, AI_STAGE_TRANSITION_MS);
        }

        return () => {
            if (raf1) window.cancelAnimationFrame(raf1);
            if (raf2) window.cancelAnimationFrame(raf2);
            if (settleTimer) window.clearTimeout(settleTimer);
        };
    }, [aiOpen, isDashboard]);

    useEffect(() => {
        return () => {
            document.documentElement.style.overflow = '';
        };
    }, []);

    const sidebarOpen = isDesktop ? true : mobileOpen;
    const toggleSidebar = () => {
        if (!isDesktop) {
            setMobileOpen((v) => !v);
        }
    };

    const handleMainMenuClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            if (!isDashboard || aiOpen) return;

            const target = e.target as HTMLElement | null;
            if (!target) return;

            if (
                target.closest(
                    'a, button, input, textarea, select, label, [role="button"], [role="switch"], [role="option"], [role="menuitem"], header, nav, aside, .ant-pagination, .ant-switch'
                )
            ) {
                lastEmptyTapRef.current = null;
                return;
            }

            const mainContent = document.querySelector('[data-dashboard-main-content="true"]');
            if (!mainContent) return;

            const contentRect = mainContent.getBoundingClientRect();
            if (e.clientY < contentRect.bottom - 2) {
                lastEmptyTapRef.current = null;
                return;
            }

            const now = performance.now();
            const prev = lastEmptyTapRef.current;

            if (
                prev &&
                now - prev.time <= AI_DOUBLE_TAP_MS &&
                Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= AI_TAP_MAX_DISTANCE_PX
            ) {
                lastEmptyTapRef.current = null;
                setMobileOpen(false);
                setAiOpen(true);
                return;
            }

            lastEmptyTapRef.current = { time: now, x: e.clientX, y: e.clientY };
        },
        [isDashboard, aiOpen]
    );

    const renderScene = useCallback(
        (sceneLocation: Location) => (
            <React.Suspense fallback={<Spinner centered />}>
                <Switch location={sceneLocation}>
                    <Route path={'/'} exact>
                        <DashboardContainer />
                    </Route>
                    {routes.account.map(({ path, component: Component }) => (
                        <Route key={path} path={`/account/${path}`.replace('//', '/')} exact>
                            <AccountAppearanceContext.Provider value={true}>
                                <Component />
                            </AccountAppearanceContext.Provider>
                        </Route>
                    ))}
                    <Route path={'*'}>
                        <NotFound />
                    </Route>
                </Switch>
            </React.Suspense>
        ),
        []
    );

    return (
        <AccountNavigationMotion>
            <StageBackdrop $active={stageActive}>
                <MainStageSurface
                    $active={stageActive}
                    $shrunk={stageShrunk}
                    $scrollY={stageScrollY}
                    $optimize={preferences.visualMode === 'optimize'}
                    onClick={handleMainMenuClick}
                    aria-hidden={aiOpen && isDashboard ? true : undefined}
                >
                    <NavigationBar
                        sidebar={{ open: sidebarOpen, onToggle: toggleSidebar, controlsId: 'app-sidebar' }}
                    />
                    <AccountOverlayStyles />
                    <Shell>
                        <AppSidebar open={sidebarOpen} isDesktop={isDesktop} onClose={() => setMobileOpen(false)} />
                        <AccountContent $withIsland={isAccount}>
                            {isAccount ? (
                                <AccountMotionScene renderScene={renderScene} />
                            ) : (
                                <TransitionRouter>{renderScene(location)}</TransitionRouter>
                            )}
                        </AccountContent>
                    </Shell>
                    {isAccount && <AccountNavigation routes={routes.account} sidebarOpen={sidebarOpen} />}
                </MainStageSurface>
            </StageBackdrop>
            <LuminolAssistant open={isDashboard && aiOpen} onRequestClose={() => setAiOpen(false)} />
        </AccountNavigationMotion>
    );
};
