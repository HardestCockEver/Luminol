import TransferListener from '@/components/server/TransferListener';
import MemoryAlertListener from '@/components/server/MemoryAlertListener';
import React, { useEffect, useState } from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import NavigationBar from '@/components/NavigationBar';
import TransitionRouter from '@/TransitionRouter';
import WebsocketHandler from '@/components/server/WebsocketHandler';
import { ServerContext } from '@/state/server';
import Spinner from '@/components/elements/Spinner';
import { NotFound, ServerError } from '@/components/elements/ScreenBlock';
import { httpErrorToHuman } from '@/api/http';
import { useStoreState } from 'easy-peasy';
import InstallListener from '@/components/server/InstallListener';
import ErrorBoundary from '@/components/elements/ErrorBoundary';
import { useLocation } from 'react-router';
import ConflictStateRenderer from '@/components/server/ConflictStateRenderer';
import PermissionRoute from '@/components/elements/PermissionRoute';
import routes from '@/routers/routes';
import ServerSidebar from '@/components/server/ServerSidebar';
import useMediaQuery from '@/plugins/useMediaQuery';
import styled from 'styled-components/macro';

const Shell = styled.div`
    display: flex;
    align-items: flex-start;
    min-height: calc(100vh - 3.25rem);
`;

const Main = styled.div`
    flex: 1;
    min-width: 0;
    position: relative;
`;

export default () => {
    const match = useRouteMatch<{ id: string }>();
    const location = useLocation();

    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const [error, setError] = useState('');

    const id = ServerContext.useStoreState((state) => state.server.data?.id);
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const serverName = ServerContext.useStoreState((state) => state.server.data?.name);
    const inConflictState = ServerContext.useStoreState((state) => state.server.inConflictState);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data?.isTransferring || false);
    const serverId = ServerContext.useStoreState((state) => state.server.data?.internalId);
    const getServer = ServerContext.useStoreActions((actions) => actions.server.getServer);
    const clearServerState = ServerContext.useStoreActions((actions) => actions.clearServerState);

    const isDesktop = useMediaQuery('(min-width: 1024px)');
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const sidebarOpen = isDesktop ? true : mobileOpen;
    const toggleSidebar = () => {
        if (!isDesktop) {
            setMobileOpen((v) => !v);
        }
    };

    const to = (value: string, url = false) => {
        if (value === '/') {
            return url ? match.url : match.path;
        }
        return `${(url ? match.url : match.path).replace(/\/*$/, '')}/${value.replace(/^\/+/, '')}`;
    };

    useEffect(
        () => () => {
            clearServerState();
        },
        []
    );

    useEffect(() => {
        setError('');

        getServer(match.params.id).catch((error) => {
            console.error(error);
            setError(httpErrorToHuman(error));
        });

        return () => {
            clearServerState();
        };
    }, [match.params.id]);

    return (
        <React.Fragment key={'server-router'}>
            <NavigationBar sidebar={uuid && id ? { open: sidebarOpen, onToggle: toggleSidebar } : undefined} />
            {!uuid || !id ? (
                error ? (
                    <ServerError message={error} />
                ) : (
                    <Spinner size={'large'} fullscreen />
                )
            ) : (
                <Shell>
                    <ServerSidebar
                        open={sidebarOpen}
                        isDesktop={isDesktop}
                        onClose={() => setMobileOpen(false)}
                        basePath={match.url}
                        serverName={serverName || ''}
                        rootAdmin={rootAdmin}
                        internalId={serverId}
                    />
                    <Main>
                        <InstallListener />
                        <TransferListener />
                        <MemoryAlertListener />
                        <WebsocketHandler />
                        {isTransferring ||
                        (inConflictState && (!rootAdmin || (rootAdmin && !location.pathname.endsWith(`/server/${id}`)))) ? (
                            <ConflictStateRenderer />
                        ) : (
                            <ErrorBoundary>
                                <TransitionRouter>
                                    <Switch location={location}>
                                        {routes.server.map(({ path, permission, component: Component }) => (
                                            <PermissionRoute key={path} permission={permission} path={to(path)} exact>
                                                <Spinner.Suspense>
                                                    <Component />
                                                </Spinner.Suspense>
                                            </PermissionRoute>
                                        ))}
                                        <Route path={'*'} component={NotFound} />
                                    </Switch>
                                </TransitionRouter>
                            </ErrorBoundary>
                        )}
                    </Main>
                </Shell>
            )}
        </React.Fragment>
    );
};
