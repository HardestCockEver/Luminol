import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Dropdown } from 'antd';
import styled, { css } from 'styled-components/macro';
import { Activity, ArrowUpRight, CircleUser, KeyRound, LogOut, ShieldCheck, Terminal } from 'lucide';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import Avatar from '@/components/Avatar';
import { LuminolIcon, luminolDropdownProps } from '@/components/luminol/LuminolTheme';

type IconValue = React.ComponentProps<typeof LuminolIcon>['icon'];

interface LinkItem {
    key: string;
    label: string;
    icon: IconValue;
    to: string;
    exact?: boolean;
}

interface Props {
    /** The button that toggles the menu. */
    children: React.ReactElement;
    onLogout: () => void;
}

const accountLinks: LinkItem[] = [
    { key: 'account', label: 'Account Settings', icon: CircleUser, to: '/account', exact: true },
    { key: 'api', label: 'API Credentials', icon: Terminal, to: '/account/api' },
    { key: 'ssh', label: 'SSH Keys', icon: KeyRound, to: '/account/ssh' },
    { key: 'activity', label: 'Activity', icon: Activity, to: '/account/activity' },
];

const ITEM_SELECTOR = '[role="menuitem"]';

const isActive = (pathname: string, { to, exact }: LinkItem) => {
    const path = pathname.replace(/\/+$/, '') || '/';

    return exact ? path === to : path === to || path.startsWith(`${to}/`);
};

const Panel = styled.div`
    width: min(16.5rem, calc(100vw - 1.5rem));
    padding: 0.25rem;
    color: var(--luminol-text);
    outline: none;
`;

const Identity = styled.div`
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.5rem;
`;

const AvatarFrame = styled.span`
    display: block;
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    overflow: hidden;
    border-radius: 999px;
    box-shadow: 0 0 0 2px var(--luminol-elevated), 0 0 0 3px rgba(var(--luminol-primary-rgb), 0.6),
        0 0 14px rgba(var(--luminol-primary-rgb), 0.35);
`;

const IdentityText = styled.div`
    flex: 1;
    min-width: 0;
    line-height: 1.25rem;
`;

const Name = styled.p`
    margin: 0;
    overflow: hidden;
    color: var(--luminol-text);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.25rem;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const Email = styled.p`
    margin: 0;
    overflow: hidden;
    color: var(--luminol-text-muted);
    font-size: 0.75rem;
    line-height: 1rem;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const Separator = styled.div`
    height: 1px;
    margin: 0.25rem 0.375rem;
    background: var(--luminol-border);
`;

const itemStyles = css`
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-height: 2.125rem;
    padding: 0 0.625rem;
    overflow: hidden;
    color: var(--luminol-text-secondary);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    text-align: left;
    text-decoration: none;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition: color 120ms ease, background-color 120ms ease;
    animation: luminol-item-in 220ms cubic-bezier(0.2, 0.8, 0.3, 1) both;
    animation-delay: calc(var(--item-index, 0) * 22ms + 40ms);

    /* Keep the absolutely positioned ripple out of the flex layout. */
    & > *:not(.luminol-ripple) {
        position: relative;
        z-index: 1;
    }

    svg {
        flex: none;
        color: var(--luminol-text-muted);
        transition: color 120ms ease;
    }

    &:hover,
    &:focus-visible {
        color: var(--luminol-text);
        background: var(--luminol-hover);
        outline: none;
    }

    &:hover svg,
    &:focus-visible svg {
        color: var(--luminol-primary);
    }

    &[aria-current='page'] {
        color: var(--luminol-primary-light);
        background: rgba(var(--luminol-primary-rgb), 0.12);
    }

    &[aria-current='page'] svg {
        color: var(--luminol-primary);
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const ItemLink = styled(Link)`
    ${itemStyles};
`;

const ItemAnchor = styled.a`
    ${itemStyles};
`;

const LogoutButton = styled.button`
    ${itemStyles};

    &:hover,
    &:focus-visible {
        color: #fda4af;
        background: rgba(244, 63, 94, 0.12);
    }

    &:hover svg,
    &:focus-visible svg {
        color: #fb7185;
    }
`;

const Label = styled.span`
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const indexStyle = (index: number) => ({ '--item-index': index } as React.CSSProperties);

const AccountMenu = ({ children, onLogout }: Props) => {
    const user = useStoreState((state: ApplicationStore) => state.user.data!);
    const { pathname } = useLocation();
    const [open, setOpen] = useState(false);
    const panelRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const openedByKeyboard = useRef<'first' | 'last' | null>(null);

    // Building the panel the first time (icon geometry, styles, layout) takes 100-300ms on a phone.
    // Mount it hidden once the browser is idle after page load, so a tap only has to show it.
    const [prepared, setPrepared] = useState(false);
    useEffect(() => {
        if (typeof window.requestIdleCallback === 'function') {
            const id = window.requestIdleCallback(() => setPrepared(true), { timeout: 2000 });
            return () => window.cancelIdleCallback(id);
        }
        const id = window.setTimeout(() => setPrepared(true), 300);
        return () => window.clearTimeout(id);
    }, []);

    const getItems = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) || []);

    // A pre-mounted popup still has display:none until the trigger aligns it. Wait until its
    // items can actually receive focus rather than focusing the hidden panel on the first frame.
    useEffect(() => {
        if (!open || !openedByKeyboard.current) return undefined;
        const edge = openedByKeyboard.current;
        openedByKeyboard.current = null;

        let attempts = 0;
        let frame = 0;
        const focusItem = () => {
            const items = getItems();
            const item = items[edge === 'last' ? items.length - 1 : 0];
            if (item && item.getClientRects().length) {
                item.focus({ preventScroll: true });
                if (document.activeElement === item) return;
            }
            if (++attempts < 30) frame = requestAnimationFrame(focusItem);
        };
        frame = requestAnimationFrame(focusItem);

        return () => cancelAnimationFrame(frame);
    }, [open]);

    const onPanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            triggerRef.current?.focus({ preventScroll: true });
            return;
        }
        if (event.key === 'Tab') {
            // Leave the menu normally on Tab instead of trapping focus in a hidden panel.
            event.stopPropagation();
            setOpen(false);
            triggerRef.current?.focus({ preventScroll: true });
            return;
        }

        const items = getItems();
        if (!items.length) return;

        const index = items.indexOf(document.activeElement as HTMLElement);
        let next: number;
        switch (event.key) {
            case 'ArrowDown':
                next = (index + 1) % items.length;
                break;
            case 'ArrowUp':
                next = index <= 0 ? items.length - 1 : index - 1;
                break;
            case 'Home':
                next = 0;
                break;
            case 'End':
                next = items.length - 1;
                break;
            default:
                return;
        }

        event.preventDefault();
        items[next].focus({ preventScroll: true });
    };

    const close = () => setOpen(false);

    const trigger = React.cloneElement(children, {
        ref: triggerRef,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
            openedByKeyboard.current = null;
            children.props.onPointerDown?.(event);
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                // Record intent before the dropdown's click handler commits the open state.
                openedByKeyboard.current = 'first';
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (open) {
                    const items = getItems();
                    items[event.key === 'ArrowDown' ? 0 : items.length - 1]?.focus({ preventScroll: true });
                } else {
                    openedByKeyboard.current = event.key === 'ArrowUp' ? 'last' : 'first';
                    setOpen(true);
                }
            }
            children.props.onKeyDown?.(event);
        },
    });

    // Memoized so opening and closing the menu doesn't re-render the items and their icons.
    const panel = useMemo(
        () => (
            <Panel ref={panelRef} onKeyDown={onPanelKeyDown}>
                <Identity>
                    <AvatarFrame aria-hidden>
                        <Avatar.User size={40} />
                    </AvatarFrame>
                    <IdentityText>
                        <Name>{user.username}</Name>
                        <Email>{user.email}</Email>
                    </IdentityText>
                </Identity>
                <Separator role={'separator'} />
                <div role={'menu'} aria-label={'Account'}>
                    {accountLinks.map((item, index) => (
                        <ItemLink
                            key={item.key}
                            to={item.to}
                            role={'menuitem'}
                            data-luminol-ripple={'true'}
                            aria-current={isActive(pathname, item) ? 'page' : undefined}
                            style={indexStyle(index)}
                            onClick={close}
                        >
                            <LuminolIcon icon={item.icon} size={18} />
                            <Label>{item.label}</Label>
                        </ItemLink>
                    ))}
                    {user.rootAdmin && (
                        <ItemAnchor
                            href={'/admin'}
                            role={'menuitem'}
                            data-luminol-ripple={'true'}
                            style={indexStyle(accountLinks.length)}
                            onClick={close}
                        >
                            <LuminolIcon icon={ShieldCheck} size={18} />
                            <Label>Admin Panel</Label>
                            <LuminolIcon icon={ArrowUpRight} size={15} />
                        </ItemAnchor>
                    )}
                    <Separator role={'separator'} />
                    <LogoutButton
                        type={'button'}
                        role={'menuitem'}
                        style={indexStyle(accountLinks.length + (user.rootAdmin ? 1 : 0))}
                        onClick={() => {
                            close();
                            onLogout();
                        }}
                    >
                        <LuminolIcon icon={LogOut} size={18} />
                        <Label>Log Out</Label>
                    </LogoutButton>
                </div>
            </Panel>
        ),
        [user, pathname, onLogout]
    );

    return (
        <Dropdown
            {...luminolDropdownProps}
            transitionName={'luminol-account-motion'}
            open={open}
            forceRender={prepared}
            onOpenChange={(next) => setOpen(next)}
            trigger={['click']}
            placement={'bottomRight'}
            classNames={{ root: 'luminol-account-dropdown' }}
            popupRender={() => panel}
        >
            {trigger}
        </Dropdown>
    );
};

export default AccountMenu;
