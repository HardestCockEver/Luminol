import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components/macro';

interface Props {
    children: React.ReactNode;
    renderToggle: (onClick: (e: React.MouseEvent<any, MouseEvent>) => void) => React.ReactElement;
}

const CLOSE_DURATION_MS = 135;

const menuOpenDown = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, -6px, 0) scale(0.95);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const menuOpenUp = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 6px, 0) scale(0.95);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const menuCloseDown = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, -5px, 0) scale(0.96);
    }
`;

const menuCloseUp = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 5px, 0) scale(0.96);
    }
`;

const MenuSurface = styled.div<{ $ready: boolean; $closing: boolean; $upward: boolean }>`
    position: fixed;
    z-index: 1080;
    min-width: 11rem;
    max-width: calc(100vw - 16px);
    padding: 4px;
    box-sizing: border-box;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.35) transparent;

    &::-webkit-scrollbar {
        width: 4px;
        height: 4px;
    }

    &::-webkit-scrollbar-track,
    &::-webkit-scrollbar-track-piece {
        background: transparent;
        margin: 2px 0;
    }

    &::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 999px;
        background: rgba(128, 128, 128, 0.35);
        -webkit-box-shadow: none;
        box-shadow: none;
    }

    &::-webkit-scrollbar-thumb:hover {
        background: rgba(128, 128, 128, 0.5);
    }
    background: var(--luminol-elevated, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2e2e2e);
    border-radius: 10px;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    transform-origin: ${(props) => (props.$upward ? 'bottom right' : 'top right')};

    html[data-luminol-mode='light'] && {
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
    }

    html[data-luminol-glass='on'] && {
        background: var(--luminol-glass-bg);
        border: 0;
        border-radius: 11px;
        box-shadow: var(--luminol-glass-shadow);
        -webkit-backdrop-filter: var(--luminol-glass-filter);
        backdrop-filter: var(--luminol-glass-filter);
    }
    opacity: ${(props) => (props.$ready ? 1 : 0)};
    pointer-events: ${(props) => (!props.$ready || props.$closing ? 'none' : 'auto')};
    will-change: transform, opacity;
    animation: ${(props) =>
        !props.$ready
            ? 'none'
            : props.$closing
            ? props.$upward
                ? css`
                      ${menuCloseUp} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
                : css`
                      ${menuCloseDown} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
            : props.$upward
            ? css`
                  ${menuOpenUp} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `
            : css`
                  ${menuOpenDown} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `};

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

export const DropdownButtonRow = styled.button<{ danger?: boolean }>`
    --dropdown-hover-bg: ${(props) =>
        props.danger ? 'var(--luminol-danger-bg, rgba(244, 63, 94, 0.14))' : 'var(--luminol-hover, #262626)'};
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    padding: 6px 10px;
    color: ${(props) => (props.danger ? 'var(--luminol-danger-text, #f87171)' : 'var(--luminol-text, #e5e5e5)')};
    font-family: inherit;
    font-size: 13px;
    font-weight: 450;
    line-height: 18px;
    text-align: left;
    white-space: nowrap;
    background: transparent;
    border: 0;
    border-radius: 7px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    html[data-luminol-glass='on'] && {
        --dropdown-hover-bg: ${(props) =>
            props.danger ? 'var(--luminol-danger-bg, rgba(244, 63, 94, 0.16))' : 'var(--luminol-glass-hover)'};
    }

    svg {
        flex: none;
        color: ${(props) =>
            props.danger ? 'var(--luminol-danger-text, #f87171)' : 'var(--luminol-text-muted, #9ca3af)'};
        transition: color 120ms ease;
    }

    &:hover,
    &:focus-visible {
        color: ${(props) => (props.danger ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-text, #ffffff)')};
        background: var(--dropdown-hover-bg);
        outline: none;

        svg {
            color: ${(props) =>
                props.danger ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-text, #ffffff)'};
        }
    }
`;

export const DropdownDivider = styled.div`
    height: 1px;
    margin: 4px 2px;
    background: var(--luminol-border-subtle, #2a2a2a);

    html[data-luminol-glass='on'] && {
        background: var(--luminol-glass-divider);
    }
`;

export interface DropdownMenuHandle {
    triggerMenu: (posX?: number) => void;
}

interface Coordinates {
    left: number;
    top: number;
    maxHeight: number;
    upward: boolean;
}

const MARGIN = 8;

const DropdownMenu = forwardRef<DropdownMenuHandle, Props>(({ children, renderToggle }, ref) => {
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [ready, setReady] = useState(false);
    const [closing, setClosing] = useState(false);
    const [coords, setCoords] = useState<Coordinates>({ left: MARGIN, top: MARGIN, maxHeight: 360, upward: false });
    const anchorXRef = useRef<number | null>(null);
    const triggerWrapRef = useRef<HTMLSpanElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<number | null>(null);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

    const updatePosition = useCallback(() => {
        const wrapEl = triggerWrapRef.current;
        if (!wrapEl) return;

        const targetEl =
            wrapEl.offsetWidth === 0 && wrapEl.firstElementChild instanceof HTMLElement
                ? wrapEl.firstElementChild
                : wrapEl;
        const rect = targetEl.getBoundingClientRect();
        const vv = typeof window !== 'undefined' ? window.visualViewport : null;
        const viewportLeft = vv ? vv.offsetLeft : 0;
        const viewportTop = vv ? vv.offsetTop : 0;
        const viewportWidth = vv ? vv.width : document.documentElement.clientWidth || window.innerWidth;
        const viewportHeight = vv ? vv.height : window.innerHeight;

        const menuWidth = menuRef.current ? menuRef.current.offsetWidth : 180;
        const menuHeight = menuRef.current ? menuRef.current.scrollHeight : 256;

        const desiredLeft = anchorXRef.current !== null ? anchorXRef.current : rect.right - menuWidth;
        const minLeft = viewportLeft + MARGIN;
        const maxLeft = Math.max(minLeft, viewportLeft + viewportWidth - menuWidth - MARGIN);
        const left = Math.round(Math.min(Math.max(desiredLeft, minLeft), maxLeft));

        const maxAvailableHeight = Math.round(Math.max(120, viewportHeight - MARGIN * 2));
        const clampedHeight = Math.min(menuHeight, maxAvailableHeight);

        const spaceBelow = viewportTop + viewportHeight - rect.bottom - MARGIN - 4;
        const spaceAbove = rect.top - viewportTop - MARGIN - 4;

        let top: number;
        let upward = false;
        if (spaceBelow >= clampedHeight || spaceBelow >= spaceAbove) {
            top = Math.min(rect.bottom + 4, viewportTop + viewportHeight - clampedHeight - MARGIN);
        } else {
            upward = true;
            top = Math.max(viewportTop + MARGIN, rect.top - clampedHeight - 4);
        }
        top = Math.round(Math.max(viewportTop + MARGIN, top));

        setCoords((prev) => {
            if (
                prev.left === left &&
                prev.top === top &&
                prev.maxHeight === maxAvailableHeight &&
                prev.upward === upward
            ) {
                return prev;
            }
            return {
                left,
                top,
                maxHeight: maxAvailableHeight,
                upward,
            };
        });
    }, []);

    const closeMenu = useCallback(() => {
        clearCloseTimer();
        setOpen(false);
        setClosing(true);
        closeTimerRef.current = window.setTimeout(() => {
            setMounted(false);
            setClosing(false);
            setReady(false);
            closeTimerRef.current = null;
        }, CLOSE_DURATION_MS);
    }, [clearCloseTimer]);

    const openMenu = useCallback(() => {
        clearCloseTimer();
        setClosing(false);
        setReady(false);
        setMounted(true);
        setOpen(true);
    }, [clearCloseTimer]);

    useImperativeHandle(ref, () => ({
        triggerMenu: (posX?: number) => {
            anchorXRef.current = typeof posX === 'number' ? posX : null;
            if (open) {
                closeMenu();
            } else {
                openMenu();
            }
        },
    }));

    const onToggleClick = (event: React.MouseEvent<any, MouseEvent>) => {
        event.preventDefault();
        event.stopPropagation();
        anchorXRef.current = null;
        if (open) {
            closeMenu();
        } else {
            openMenu();
        }
    };

    useLayoutEffect(() => {
        if (!open) return;
        updatePosition();
        setReady(true);
    }, [open, children, updatePosition]);

    useEffect(() => {
        if (!open) return undefined;

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target && !triggerWrapRef.current?.contains(target) && !menuRef.current?.contains(target)) {
                closeMenu();
            }
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeMenu();
            }
        };

        const onViewportChange = () => updatePosition();

        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, true);
        window.visualViewport?.addEventListener('resize', onViewportChange);
        window.visualViewport?.addEventListener('scroll', onViewportChange);

        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('resize', onViewportChange);
            window.removeEventListener('scroll', onViewportChange, true);
            window.visualViewport?.removeEventListener('resize', onViewportChange);
            window.visualViewport?.removeEventListener('scroll', onViewportChange);
        };
    }, [open, closeMenu, updatePosition]);

    return (
        <>
            <span ref={triggerWrapRef} style={{ display: 'inline-flex', flex: 'none' }}>
                {renderToggle(onToggleClick)}
            </span>
            {mounted &&
                typeof document !== 'undefined' &&
                createPortal(
                    <MenuSurface
                        ref={menuRef}
                        role={'menu'}
                        $ready={ready}
                        $closing={closing}
                        $upward={coords.upward}
                        data-luminol-ripple='false'
                        style={{
                            left: coords.left,
                            top: coords.top,
                            maxHeight: coords.maxHeight,
                        }}
                        onClick={(e) => {
                            e.stopPropagation();
                            closeMenu();
                        }}
                    >
                        {children}
                    </MenuSurface>,
                    document.body
                )}
        </>
    );
});

DropdownMenu.displayName = 'LuminolDropdownMenu';

export default DropdownMenu;
