import * as React from 'react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Button, Layout, Tooltip } from 'antd';
import { CircleUser, Layers } from 'lucide';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import SearchContainer from '@/components/dashboard/search/SearchContainer';
import styled from 'styled-components/macro';
import http from '@/api/http';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import Spinner from '@/components/elements/Spinner';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import AccountMenu from '@/components/AccountMenu';

const Header = styled(Layout.Header)`
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    height: 4rem;
    padding: 0 max(1rem, calc((100vw - 1200px) / 2));
    overflow-x: auto;
    background: rgba(var(--luminol-background-rgb), 0.88) !important;
    border-bottom: 1px solid var(--luminol-border);
    -webkit-backdrop-filter: blur(12px) saturate(125%);
    backdrop-filter: blur(12px) saturate(125%);
`;

const Navigation = styled.nav`
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.25rem;
`;

const Brand = styled(Link)`
    flex: 1;
    color: var(--luminol-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
        color: var(--luminol-primary-light);
    }
`;

const NavigationButton = styled(Button)`
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    min-width: 3rem;
    height: 3rem;
    margin-left: 0.25rem;
    color: var(--luminol-text-secondary) !important;
    border-radius: 12px !important;

    &:hover,
    &:focus-visible {
        color: var(--luminol-primary) !important;
        background: rgba(var(--luminol-primary-rgb), 0.16) !important;
    }

    &.active,
    &.ant-dropdown-open {
        color: var(--luminol-primary-light) !important;
        background: rgba(var(--luminol-primary-rgb), 0.2) !important;
        box-shadow: none;
    }
`;

const icon = (value: React.ComponentProps<typeof LuminolIcon>['icon']) => <LuminolIcon icon={value} size={19} />;

export default () => {
    const name = useStoreState((state: ApplicationStore) => state.settings.data!.name);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const onTriggerLogout = () => {
        setIsLoggingOut(true);
        http.post('/auth/logout').finally(() => {
            window.location.href = '/';
        });
    };

    return (
        <>
            <SpinnerOverlay visible={isLoggingOut} fixed size={Spinner.Size.LARGE} />
            <Header>
                <Brand to={'/'}>{name}</Brand>
                <Navigation className={'luminol-navigation'} aria-label={'Primary navigation'}>
                    <SearchContainer />
                    <Tooltip title={'Dashboard'} placement={'bottom'}>
                        <NavLink to={'/'} exact>
                            <NavigationButton
                                type={'text'}
                                data-luminol-ripple='true'
                                icon={icon(Layers)}
                                aria-label={'Dashboard'}
                            />
                        </NavLink>
                    </Tooltip>
                    <AccountMenu onLogout={onTriggerLogout}>
                        <NavigationButton
                            type={'text'}
                            data-luminol-ripple='true'
                            icon={icon(CircleUser)}
                            aria-label={'Account'}
                        />
                    </AccountMenu>
                </Navigation>
            </Header>
        </>
    );
};
