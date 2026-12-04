import * as React from 'react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Layout } from 'antd';
import { CircleUser, PanelLeftClose, PanelLeftOpen } from 'lucide';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import styled from 'styled-components/macro';
import http from '@/api/http';
import Avatar from '@/components/Avatar';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import Spinner from '@/components/elements/Spinner';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import AccountMenu from '@/components/AccountMenu';

interface Props {
    sidebar?: {
        open: boolean;
        onToggle: () => void;
        controlsId?: string;
    };
}

const Header = styled(Layout.Header)<{ $flush?: boolean }>`
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    height: 3.25rem !important;
    line-height: 1 !important;
    padding: ${(props) => (props.$flush ? '0 0.875rem' : '0 max(1rem, calc((100vw - 1200px) / 2))')};
    overflow-x: auto;
    background: rgba(var(--luminol-background-rgb), 0.88) !important;
    border-bottom: 1px solid var(--luminol-border);
    -webkit-backdrop-filter: blur(12px) saturate(125%);
    backdrop-filter: blur(12px) saturate(125%);

    @media (min-width: 1024px) {
        padding: ${(props) => (props.$flush ? '0 1rem' : '0 max(1rem, calc((100vw - 1200px) / 2))')};
    }
`;

const Navigation = styled.nav`
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 2px;
`;

const Brand = styled(Link)`
    flex: 1;
    color: var(--luminol-text);
    font-size: 15px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
    white-space: nowrap;

    &:hover {
        color: var(--luminol-primary-light);
    }
`;

const SidebarToggleButton = styled(Button)`
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 30px !important;
    min-width: 30px !important;
    height: 30px !important;
    padding: 0 !important;
    margin-left: -4px;
    margin-right: 4px;
    color: var(--luminol-text-secondary) !important;
    border-radius: 6px !important;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text) !important;
        background: var(--luminol-hover) !important;
    }

    @media (min-width: 1024px) {
        display: none !important;
    }
`;

const NavigationButton = styled(Button)`
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    width: 34px !important;
    min-width: 34px !important;
    height: 34px !important;
    padding: 0 !important;
    margin-left: 0;
    color: var(--luminol-text-secondary) !important;
    border-radius: 7px !important;

    &:hover,
    &:focus-visible {
        color: var(--luminol-primary) !important;
        background: var(--luminol-hover) !important;
    }

    &.active,
    &.ant-dropdown-open {
        color: var(--luminol-primary-light) !important;
        background: var(--luminol-hover) !important;
        box-shadow: none;
    }
`;

const HeaderAvatarRing = styled.span`
    display: inline-flex;
    width: 24px;
    height: 24px;
    border-radius: 999px;
    overflow: hidden;
    box-shadow: 0 0 0 1.5px var(--luminol-border);
`;

const icon = (value: React.ComponentProps<typeof LuminolIcon>['icon']) => <LuminolIcon icon={value} size={18} />;

export default ({ sidebar }: Props) => {
    const name = useStoreState((state: ApplicationStore) => state.settings.data!.name);
    const hasUser = useStoreState((state: ApplicationStore) => Boolean(state.user.data));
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
            <Header $flush={Boolean(sidebar)}>
                {sidebar && (
                    <SidebarToggleButton
                        type={'text'}
                        data-luminol-ripple='false'
                        aria-label={'Toggle navigation sidebar'}
                        aria-expanded={sidebar.open}
                        aria-controls={sidebar.controlsId || 'server-sidebar'}
                        icon={<LuminolIcon icon={sidebar.open ? PanelLeftClose : PanelLeftOpen} size={17} />}
                        onClick={sidebar.onToggle}
                    />
                )}
                <Brand to={'/'}>{name}</Brand>
                <Navigation className={'luminol-navigation'} aria-label={'Primary navigation'}>
                    <AccountMenu onLogout={onTriggerLogout}>
                        <NavigationButton
                            type={'text'}
                            data-luminol-ripple='false'
                            icon={
                                hasUser ? (
                                    <HeaderAvatarRing>
                                        <Avatar.User size={24} previewable={false} />
                                    </HeaderAvatarRing>
                                ) : (
                                    icon(CircleUser)
                                )
                            }
                            aria-label={'Account'}
                        />
                    </AccountMenu>
                </Navigation>
            </Header>
        </>
    );
};
