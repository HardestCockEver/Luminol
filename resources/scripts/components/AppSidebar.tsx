import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import styled, { css } from 'styled-components/macro';
import useSWR from 'swr';
import {
    Activity,
    CircleUserRound,
    CodeXml,
    ExternalLink,
    KeyRound,
    LayoutGrid,
    LogOut,
    Server as ServerIcon,
    ShieldCheck,
    SlidersHorizontal,
    X,
} from 'lucide';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import getServers from '@/api/getServers';
import { Server } from '@/api/server/getServer';
import { PaginatedResult } from '@/api/http';
import http from '@/api/http';
import Avatar from '@/components/Avatar';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import Spinner from '@/components/elements/Spinner';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';
import { useAccountNavigationMotion } from '@/components/dashboard/AccountNavigationMotion';

interface Props {
    open: boolean;
    isDesktop: boolean;
    onClose: () => void;
}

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
    display: flex;
    flex-direction: column;
    min-height: 100%;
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

const UserBlock = styled.div<{ $simple?: boolean }>`
    padding: ${(props) => (props.$simple ? '0 0 10px' : '0 9px 10px')};
    margin-bottom: 6px;
    border-bottom: 1px solid var(--luminol-border-subtle, #262626);

    html[data-luminol-glass='on'] & {
        border-bottom-color: var(--luminol-glass-divider, rgba(255, 255, 255, 0.07));
    }
    ${(props) =>
        props.$simple &&
        css`
            display: flex;
            justify-content: center;
        `}
`;

const CompactUserBadge = styled.div`
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    user-select: none;
`;

const CompactAvatarFrame = styled.span`
    display: block;
    width: 34px;
    height: 34px;
    overflow: hidden;
    border-radius: 999px;
    box-shadow: 0 0 0 2px var(--luminol-sidebar-bg, #171717), 0 0 0 3px var(--luminol-border);

    html[data-luminol-glass='on'] & {
        box-shadow: 0 0 0 1.5px var(--luminol-glass-divider, rgba(255, 255, 255, 0.12));
    }
`;

const CompactOnlineDot = styled.span`
    position: absolute;
    right: -1px;
    bottom: -1px;
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: #22c55e;
    border: 2px solid var(--luminol-sidebar-bg, #171717);

    html[data-luminol-glass='on'] & {
        border: 0;
        box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.35);
    }
`;

const DefaultUserRow = styled.div`
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
`;

const DefaultUserText = styled.div`
    min-width: 0;
    flex: 1;
`;

const EyebrowRow = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 1px 0 2px;
`;

const Eyebrow = styled.span`
    display: block;
    font-size: 11px;
    font-weight: 500;
    line-height: 15px;
    color: var(--luminol-text-muted, #6e6e6e);
    user-select: none;
`;

const UserName = styled.p`
    margin: 2px 0 0;
    color: var(--luminol-text, #ededed);
    font-size: 14px;
    font-weight: 500;
    line-height: 19px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const UserEmail = styled.p`
    margin: 1px 0 0;
    color: var(--luminol-text-muted, #737373);
    font-size: 11.5px;
    line-height: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const NavList = styled.nav`
    display: flex;
    flex-direction: column;
    flex: 1;
`;

const GroupSection = styled.div<{ $simple?: boolean }>`
    display: flex;
    flex-direction: column;
    gap: ${(props) => (props.$simple ? '3px' : '1px')};

    & + & {
        margin-top: ${(props) => (props.$simple ? '8px' : '10px')};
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
    background: transparent;
    border: 0;
    box-sizing: border-box;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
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

const ExternalAnchor = styled.a<{ $simple?: boolean }>`
    ${linkStyles};
`;

const LogoutRow = styled.button<{ $simple?: boolean }>`
    ${linkStyles};

    &:hover,
    &:focus-visible {
        color: #f43f5e;
        background: rgba(244, 63, 94, 0.12);

        svg {
            color: #f43f5e;
        }
    }
`;

const FooterSection = styled.div`
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--luminol-border-subtle, #262626);

    html[data-luminol-glass='on'] & {
        border-top-color: var(--luminol-glass-divider, rgba(255, 255, 255, 0.07));
    }
`;

const ItemLabel = styled.span`
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const AppSidebar: React.FC<Props> = ({ open, isDesktop, onClose }) => {
    const user = useStoreState((state: ApplicationStore) => state.user.data!);
    const { preferences } = useLuminolPreferences();
    const { pathname } = useLocation();
    const motion = useAccountNavigationMotion();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const isSimple = preferences.sidebarStyle === 'simple';

    const { data: servers } = useSWR<PaginatedResult<Server>>(
        ['/api/client/servers', false, 1, ''],
        () => getServers({ page: 1 }),
        { revalidateOnFocus: false }
    );

    const isAccountPage = /^\/account(?:\/|$)/.test(pathname);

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

    const handleAccountLink = (targetPath: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (!isDesktop) {
            onClose();
        }
        if (
            !isAccountPage ||
            !motion ||
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }
        event.preventDefault();
        motion.navigate(targetPath);
    };

    const handleLogout = () => {
        setIsLoggingOut(true);
        http.post('/auth/logout').finally(() => {
            window.location.href = '/';
        });
    };

    const quickServers = (servers?.items || []).slice(0, 8);

    return (
        <>
            <SpinnerOverlay visible={isLoggingOut} fixed size={Spinner.Size.LARGE} />
            <Backdrop $open={open} onClick={onClose} aria-hidden={'true'} />
            <Aside
                id={'app-sidebar'}
                $open={open}
                $simple={isSimple}
                aria-hidden={!open}
                aria-label={'Main navigation'}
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
                            aria-label={'Close navigation'}
                            onClick={onClose}
                            data-luminol-ripple='false'
                        >
                            <LuminolIcon icon={X} size={16} reducedMotion={'always'} />
                        </CloseButton>
                    </BrandBar>

                    <UserBlock $simple={isSimple}>
                        {isSimple ? (
                            <Tooltip placement={'right'} content={`${user.username} (${user.email})`}>
                                <CompactUserBadge aria-label={user.username}>
                                    <CompactAvatarFrame aria-hidden>
                                        <Avatar.User size={34} />
                                    </CompactAvatarFrame>
                                    <CompactOnlineDot />
                                </CompactUserBadge>
                            </Tooltip>
                        ) : (
                            <DefaultUserRow>
                                <CompactUserBadge aria-hidden>
                                    <CompactAvatarFrame>
                                        <Avatar.User size={34} />
                                    </CompactAvatarFrame>
                                    <CompactOnlineDot />
                                </CompactUserBadge>
                                <DefaultUserText>
                                    <EyebrowRow>
                                        <Eyebrow>Account</Eyebrow>
                                    </EyebrowRow>
                                    <UserName title={user.username}>{user.username}</UserName>
                                    <UserEmail title={user.email}>{user.email}</UserEmail>
                                </DefaultUserText>
                            </DefaultUserRow>
                        )}
                    </UserBlock>

                    <NavList>
                        <GroupSection $simple={isSimple}>
                            {!isSimple && <GroupLabel>Overview</GroupLabel>}
                            <Tooltip placement={'right'} content={'Servers'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/'}
                                    exact
                                    $simple={isSimple}
                                    aria-label={'Servers'}
                                    onClick={!isDesktop ? onClose : undefined}
                                >
                                    <LuminolIcon icon={LayoutGrid} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>Servers</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'Activity Log'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account/activity'}
                                    $simple={isSimple}
                                    aria-label={'Activity Log'}
                                    onClick={handleAccountLink('/account/activity')}
                                >
                                    <LuminolIcon icon={Activity} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>Activity Log</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                        </GroupSection>

                        {quickServers.length > 0 && (
                            <GroupSection $simple={isSimple}>
                                {!isSimple && <GroupLabel>Quick Access</GroupLabel>}
                                {quickServers.map((srv) => (
                                    <Tooltip key={srv.uuid} placement={'right'} content={srv.name} disabled={!isSimple}>
                                        <ItemNavLink
                                            to={`/server/${srv.id}`}
                                            $simple={isSimple}
                                            aria-label={srv.name}
                                            onClick={!isDesktop ? onClose : undefined}
                                        >
                                            <LuminolIcon
                                                icon={ServerIcon}
                                                size={isSimple ? 16 : 15}
                                                reducedMotion={'always'}
                                            />
                                            {!isSimple && <ItemLabel title={srv.name}>{srv.name}</ItemLabel>}
                                        </ItemNavLink>
                                    </Tooltip>
                                ))}
                            </GroupSection>
                        )}

                        <GroupSection $simple={isSimple}>
                            {!isSimple && <GroupLabel>Security &amp; Access</GroupLabel>}
                            <Tooltip placement={'right'} content={'Account Settings'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account'}
                                    exact
                                    $simple={isSimple}
                                    aria-label={'Account Settings'}
                                    onClick={handleAccountLink('/account')}
                                >
                                    <LuminolIcon
                                        icon={CircleUserRound}
                                        size={isSimple ? 17 : 16}
                                        reducedMotion={'always'}
                                    />
                                    {!isSimple && <ItemLabel>Account Settings</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'Preferences'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account/preferences'}
                                    $simple={isSimple}
                                    aria-label={'Preferences'}
                                    onClick={handleAccountLink('/account/preferences')}
                                >
                                    <LuminolIcon
                                        icon={SlidersHorizontal}
                                        size={isSimple ? 17 : 16}
                                        reducedMotion={'always'}
                                    />
                                    {!isSimple && <ItemLabel>Preferences</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'API Credentials'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account/api'}
                                    $simple={isSimple}
                                    aria-label={'API Credentials'}
                                    onClick={handleAccountLink('/account/api')}
                                >
                                    <LuminolIcon icon={CodeXml} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>API Credentials</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                            <Tooltip placement={'right'} content={'SSH Keys'} disabled={!isSimple}>
                                <ItemNavLink
                                    to={'/account/ssh'}
                                    $simple={isSimple}
                                    aria-label={'SSH Keys'}
                                    onClick={handleAccountLink('/account/ssh')}
                                >
                                    <LuminolIcon icon={KeyRound} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>SSH Keys</ItemLabel>}
                                </ItemNavLink>
                            </Tooltip>
                        </GroupSection>

                        {user.rootAdmin && (
                            <GroupSection $simple={isSimple}>
                                {!isSimple && <GroupLabel>Admin</GroupLabel>}
                                <Tooltip placement={'right'} content={'Admin Panel'} disabled={!isSimple}>
                                    <ExternalAnchor
                                        href={'/admin'}
                                        target={'_blank'}
                                        rel={'noreferrer'}
                                        $simple={isSimple}
                                        aria-label={'Admin Panel'}
                                    >
                                        <LuminolIcon
                                            icon={ShieldCheck}
                                            size={isSimple ? 17 : 16}
                                            reducedMotion={'always'}
                                        />
                                        {!isSimple && (
                                            <>
                                                <ItemLabel>Admin Panel</ItemLabel>
                                                <LuminolIcon icon={ExternalLink} size={13} reducedMotion={'always'} />
                                            </>
                                        )}
                                    </ExternalAnchor>
                                </Tooltip>
                            </GroupSection>
                        )}

                        <FooterSection>
                            <Tooltip placement={'right'} content={'Log Out'} disabled={!isSimple}>
                                <LogoutRow
                                    type={'button'}
                                    $simple={isSimple}
                                    aria-label={'Log Out'}
                                    data-luminol-ripple='false'
                                    onClick={handleLogout}
                                >
                                    <LuminolIcon icon={LogOut} size={isSimple ? 17 : 16} reducedMotion={'always'} />
                                    {!isSimple && <ItemLabel>Log Out</ItemLabel>}
                                </LogoutRow>
                            </Tooltip>
                        </FooterSection>
                    </NavList>
                </Inner>
            </Aside>
        </>
    );
};

export default AppSidebar;
