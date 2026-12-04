import React, { createRef, useMemo } from 'react';
import { Route, Switch, useRouteMatch } from 'react-router-dom';
import LoginContainer from '@/components/auth/LoginContainer';
import ForgotPasswordContainer from '@/components/auth/ForgotPasswordContainer';
import ResetPasswordContainer from '@/components/auth/ResetPasswordContainer';
import LoginCheckpointContainer from '@/components/auth/LoginCheckpointContainer';
import { NotFound } from '@/components/elements/ScreenBlock';
import { useHistory, useLocation } from 'react-router';
import styled from 'styled-components/macro';
import { CSSTransition, SwitchTransition } from 'react-transition-group';

const AuthRoute = styled.div`
    --luminol-primary: #e5e5e5;
    --luminol-primary-rgb: 229, 229, 229;
    --luminol-primary-hover: #ffffff;
    --luminol-primary-active: #cccccc;
    --luminol-on-primary: #171717;

    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    min-height: 100dvh;
    padding: 0 16px;
    color: var(--luminol-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    background: var(--luminol-background);
`;

const AuthScene = styled.div`
    display: flex;
    flex: 1;
    flex-direction: column;

    &.auth-scene-enter {
        opacity: 0;
        transform: translateY(4px);
    }

    &.auth-scene-enter-active {
        opacity: 1;
        transform: none;
        transition: opacity 160ms ease-out, transform 160ms ease-out;
    }

    &.auth-scene-exit-active {
        opacity: 0;
        transform: translateY(-3px);
        transition: opacity 100ms ease-in, transform 100ms ease-in;
    }

    @media (prefers-reduced-motion: reduce) {
        &.auth-scene-enter,
        &.auth-scene-exit-active {
            transform: none;
        }
    }
`;

export default () => {
    const history = useHistory();
    const location = useLocation();
    const { path } = useRouteMatch();
    // Each route needs its own ref so the exiting form is never confused with the entering form.
    const sceneRef = useMemo(() => createRef<HTMLDivElement>(), [location.pathname]);

    return (
        <AuthRoute className={'luminol-auth-route'}>
            <SwitchTransition mode={'out-in'}>
                <CSSTransition
                    key={location.pathname}
                    nodeRef={sceneRef}
                    timeout={{ enter: 160, exit: 100 }}
                    classNames={'auth-scene'}
                    unmountOnExit
                >
                    <AuthScene ref={sceneRef}>
                        <Switch location={location}>
                            <Route path={`${path}/login`} component={LoginContainer} exact />
                            <Route path={`${path}/login/checkpoint`} component={LoginCheckpointContainer} />
                            <Route path={`${path}/password`} component={ForgotPasswordContainer} exact />
                            <Route path={`${path}/password/reset/:token`} component={ResetPasswordContainer} />
                            <Route path={`${path}/checkpoint`} />
                            <Route path={'*'}>
                                <NotFound onBack={() => history.push('/auth/login')} />
                            </Route>
                        </Switch>
                    </AuthScene>
                </CSSTransition>
            </SwitchTransition>
        </AuthRoute>
    );
};
