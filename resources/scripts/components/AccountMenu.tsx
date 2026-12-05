import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import styled, { css, keyframes } from 'styled-components/macro';
import { Activity, ArrowUpRight, CircleUser, KeyRound, LogOut, ShieldCheck, SlidersHorizontal, Terminal } from 'lucide';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import Avatar from '@/components/Avatar';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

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

interface Coordinates {
    left: number;
    top: number;
    upward: boolean;
}

const CLOSE_DURATION_MS = 135;
const VIEWPORT_MARGIN = 12;

const accountLinks: LinkItem[] = [
    { key: 'account', label: 'Account Settings', icon: CircleUser, to: '/account', exact: true },
    { key: 'preferences', label: 'Preferences', icon: SlidersHorizontal, to: '/account/preferences' },
    { key: 'api', label: 'API Credentials', icon: Terminal, to: '/account/api' },
    { key: 'ssh', label: 'SSH Keys', icon: KeyRound, to: '/account/ssh' },
    { key: 'activity', label: 'Activity', icon: Activity, to: '/account/activity' },
];

const ITEM_SELECTOR = '[role="menuitem"]';

const isActive = (pathname: string, { to, exact }: LinkItem) => {
    const path = pathname.replace(/\/+$/, '') || '/';

    return exact ? path === to : path === to || path.startsWith(`${to}/`);
};

const panelOpenDown = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, -6px, 0) scale(0.97);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const panelOpenUp = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 6px, 0) scale(0.97);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const panelCloseDown = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, -5px, 0) scale(0.97);
    }
`;

const panelCloseUp = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 5px, 0) scale(0.97);
    }
`;

const itemIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, -6px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const Panel = styled.div<{ $ready: boolean; $closing: boolean; $upward: boolean }>`
    position: fixed;
    z-index: 1120;
    box-sizing: border-box;
    width: min(16.5rem, calc(100vw - 1.5rem));
    padding: 0.25rem;
    color: var(--luminol-text);
    background: var(--luminol-elevated);
    border: 1px solid var(--luminol-border);
    border-radius: 12px;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45);
    outline: none;
    transform-origin: ${(props) => (props.$upward ? 'bottom right' : 'top right')};
    opacity: ${(props) => (props.$ready ? 1 : 0)};
    pointer-events: ${(props) => (!props.$ready || props.$closing ? 'none' : 'auto')};
    will-change: transform, opacity;
    animation: ${(props) =>
        !props.$ready
            ? 'none'
            : props.$closing
            ? props.$upward
                ? css`
                      ${panelCloseUp} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
                : css`
                      ${panelCloseDown} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
            : props.$upward
            ? css`
                  ${panelOpenUp} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `
            : css`
                  ${panelOpenDown} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `};

    ${(props) =>
        !props.$ready &&
        css`
            [data-account-stagger] {
                opacity: 0;
                animation: none !important;
            }
        `}

    ${(props) =>
        props.$closing &&
        css`
            [data-account-stagger] {
                animation-play-state: paused !important;
            }
        `}

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-bg, rgba(28, 28, 33, 0.56));
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow, 0 24px 54px rgba(0, 0, 0, 0.52));
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
    }
`;

const Identity = styled.div`
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.5rem;
    will-change: transform, opacity;
    animation: ${itemIn} 200ms cubic-bezier(0.2, 0.8, 0.3, 1) both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-bg, rgba(28, 28, 33, 0.56));
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow, 0 24px 54px rgba(0, 0, 0, 0.52));
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
        backdrop-filter: var(--luminol-glass-filter, blur(22px) saturate(170%));
    }
`;

const AvatarFrame = styled.span`
    display: block;
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    overflow: hidden;
    border-radius: 999px;
    box-shadow: 0 0 0 2px var(--luminol-elevated), 0 0 0 3px var(--luminol-border);

    html[data-luminol-glass='on'] & {
        box-shadow: 0 0 0 1.5px var(--luminol-glass-divider, rgba(255, 255, 255, 0.12));
    }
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

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-divider, rgba(255, 255, 255, 0.07));
    }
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
    border-radius: 8px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    will-change: transform, opacity;
    transition: color 120ms ease, background-color 120ms ease;
    animation: ${itemIn} 220ms cubic-bezier(0.2, 0.8, 0.3, 1) both;
    animation-delay: calc(var(--item-index, 0) * 24ms + 30ms);

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }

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

    html[data-luminol-glass='on'] &:hover,
    html[data-luminol-glass='on'] &:focus-visible {
        background: var(--luminol-glass-hover, rgba(255, 255, 255, 0.075));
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
        color: var(--luminol-danger-text, #fda4af);
        background: var(--luminol-danger-bg, rgba(244, 63, 94, 0.12));
    }

    &:hover svg,
    &:focus-visible svg {
        color: var(--luminol-danger-text, #fb7185);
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
    const [mounted, setMounted] = useState(false);
    const [ready, setReady] = useState(false);
    const [closing, setClosing] = useState(false);
    const [coords, setCoords] = useState<Coordinates>({ left: VIEWPORT_MARGIN, top: 56, upward: false });

    const triggerWrapRef = useRef<HTMLSpanElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const openedByKeyboard = useRef<'first' | 'last' | null>(null);
    const closeTimerRef = useRef<number | null>(null);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

    const getItems = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) || []);

    const updatePosition = useCallback(() => {
        const anchorEl = triggerWrapRef.current || triggerRef.current;
        if (!anchorEl) return;

        const rect = anchorEl.getBoundingClientRect();
        const vv = typeof window !== 'undefined' ? window.visualViewport : null;
        const viewportLeft = vv ? vv.offsetLeft : 0;
        const viewportTop = vv ? vv.offsetTop : 0;
        const vw = vv ? vv.width : document.documentElement.clientWidth || window.innerWidth;
        const vh = vv ? vv.height : window.innerHeight;

        const panelWidth = panelRef.current
            ? panelRef.current.offsetWidth
            : Math.min(264, Math.max(180, vw - VIEWPORT_MARGIN * 2));
        const panelHeight = panelRef.current ? panelRef.current.offsetHeight : 256;

        const minLeft = viewportLeft + VIEWPORT_MARGIN;
        const maxLeft = Math.max(minLeft, viewportLeft + vw - panelWidth - VIEWPORT_MARGIN);
        const left = Math.round(Math.min(Math.max(rect.right - panelWidth, minLeft), maxLeft));

        const spaceBelow = viewportTop + vh - rect.bottom - VIEWPORT_MARGIN - 8;
        const spaceAbove = rect.top - viewportTop - VIEWPORT_MARGIN - 8;
        const upward = spaceBelow < panelHeight && spaceAbove > spaceBelow;

        const rawTop = upward ? rect.top - panelHeight - 8 : rect.bottom + 8;
        const top = Math.round(Math.max(viewportTop + 8, rawTop));

        setCoords((prev) => {
            if (prev.left === left && prev.top === top && prev.upward === upward) {
                return prev;
            }
            return { left, top, upward };
        });
    }, []);

    const closeMenu = useCallback(
        (refocusTrigger = false) => {
            clearCloseTimer();
            setOpen(false);
            setClosing(true);
            openedByKeyboard.current = null;
            if (refocusTrigger) {
                triggerRef.current?.focus({ preventScroll: true });
            }
            closeTimerRef.current = window.setTimeout(() => {
                setMounted(false);
                setClosing(false);
                setReady(false);
                closeTimerRef.current = null;
            }, CLOSE_DURATION_MS);
        },
        [clearCloseTimer]
    );

    const openMenu = useCallback(
        (keyboardEdge: 'first' | 'last' | null = null) => {
            clearCloseTimer();
            openedByKeyboard.current = keyboardEdge;
            setClosing(false);
            setReady(false);
            setMounted(true);
            setOpen(true);
        },
        [clearCloseTimer]
    );

    // Measure exact layout dimensions synchronously BEFORE Frame 1 paints — zero flicker, zero sideways shift.
    useLayoutEffect(() => {
        if (!open) return;
        updatePosition();
        setReady(true);

        if (openedByKeyboard.current) {
            const edge = openedByKeyboard.current;
            openedByKeyboard.current = null;
            const items = getItems();
            const target = items[edge === 'last' ? items.length - 1 : 0];
            target?.focus({ preventScroll: true });
        }
    }, [open, updatePosition]);

    useEffect(() => {
        if (!open) return undefined;

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target instanceof Element && target.closest('[data-luminol-avatar-lightbox]')) {
                return;
            }
            if (target && !triggerWrapRef.current?.contains(target) && !panelRef.current?.contains(target)) {
                closeMenu(false);
            }
        };

        const onViewportChange = () => updatePosition();

        document.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);
        window.visualViewport?.addEventListener('resize', onViewportChange);
        window.visualViewport?.addEventListener('scroll', onViewportChange);

        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('scroll', onViewportChange, true);
            window.visualViewport?.removeEventListener('resize', onViewportChange);
            window.visualViewport?.removeEventListener('scroll', onViewportChange);
        };
    }, [open, closeMenu, updatePosition]);

    const onPanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeMenu(true);
            return;
        }
        if (event.key === 'Tab') {
            event.stopPropagation();
            closeMenu(true);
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

    const mergedClassName = [children.props.className, open ? 'active' : ''].filter(Boolean).join(' ');

    const trigger = React.cloneElement(children, {
        ref: triggerRef,
        className: mergedClassName || undefined,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onClick: (event: React.MouseEvent<HTMLElement>) => {
            event.preventDefault();
            event.stopPropagation();
            if (open) {
                closeMenu(false);
            } else {
                openMenu(openedByKeyboard.current);
            }
            children.props.onClick?.(event);
        },
        onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
            openedByKeyboard.current = null;
            children.props.onPointerDown?.(event);
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                openedByKeyboard.current = 'first';
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (open) {
                    const items = getItems();
                    items[event.key === 'ArrowDown' ? 0 : items.length - 1]?.focus({ preventScroll: true });
                } else {
                    openMenu(event.key === 'ArrowUp' ? 'last' : 'first');
                }
            }
            if (event.key === 'Escape' && open) {
                event.preventDefault();
                closeMenu(true);
            }
            children.props.onKeyDown?.(event);
        },
    });

    return (
        <>
            <span ref={triggerWrapRef} style={{ display: 'inline-flex', flex: 'none' }}>
                {trigger}
            </span>
            {mounted &&
                typeof document !== 'undefined' &&
                createPortal(
                    <Panel
                        ref={panelRef}
                        $ready={ready}
                        $closing={closing}
                        $upward={coords.upward}
                        data-luminol-ripple='false'
                        style={{ left: coords.left, top: coords.top }}
                        onKeyDown={onPanelKeyDown}
                    >
                        <Identity data-account-stagger>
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
                                    data-account-stagger
                                    aria-current={isActive(pathname, item) ? 'page' : undefined}
                                    style={indexStyle(index)}
                                    onClick={() => closeMenu(false)}
                                >
                                    <LuminolIcon icon={item.icon} size={18} />
                                    <Label>{item.label}</Label>
                                </ItemLink>
                            ))}
                            {user.rootAdmin && (
                                <ItemAnchor
                                    href={'/admin'}
                                    role={'menuitem'}
                                    data-account-stagger
                                    style={indexStyle(accountLinks.length)}
                                    onClick={() => closeMenu(false)}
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
                                data-account-stagger
                                style={indexStyle(accountLinks.length + (user.rootAdmin ? 1 : 0))}
                                onClick={() => {
                                    closeMenu(false);
                                    onLogout();
                                }}
                            >
                                <LuminolIcon icon={LogOut} size={18} />
                                <Label>Log Out</Label>
                            </LogoutButton>
                        </div>
                    </Panel>,
                    document.body
                )}
        </>
    );
};

export default AccountMenu;
