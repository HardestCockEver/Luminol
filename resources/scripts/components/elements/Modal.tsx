import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide';
import styled, { css, keyframes } from 'styled-components/macro';
import Spinner from '@/components/elements/Spinner';
import { useAccountAppearance } from '@/components/dashboard/AccountAppearance';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

export interface RequiredModalProps {
    visible: boolean;
    onDismissed: () => void;
    appear?: boolean;
    top?: boolean;
}

export interface ModalProps extends RequiredModalProps {
    dismissable?: boolean;
    closeOnEscape?: boolean;
    closeOnBackground?: boolean;
    showSpinnerOverlay?: boolean;
    maxWidth?: string;
}

const CLOSE_MS = 180;

const maskIn = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;

const maskOut = keyframes`
    from { opacity: 1; }
    to { opacity: 0; }
`;

const cardIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 12px, 0) scale(0.96);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const cardOut = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 10px, 0) scale(0.96);
    }
`;

export const ModalMask = styled.div<{ $closing?: boolean; $top?: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 1050;
    display: flex;
    align-items: ${(props) => (props.$top ? 'flex-start' : 'center')};
    justify-content: center;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.32) transparent;
    padding: ${(props) => (props.$top ? 'clamp(28px, 7vh, 72px) 14px 24px' : '18px 12px')};

    &::-webkit-scrollbar {
        width: 5px;
        height: 5px;
    }

    &::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 999px;
        background: rgba(128, 128, 128, 0.32);
        -webkit-box-shadow: none;
        box-shadow: none;
    }
    background: rgba(0, 0, 0, 0.78);
    pointer-events: ${(props) => (props.$closing ? 'none' : 'auto')};
    backface-visibility: hidden;
    will-change: opacity;
    animation: ${(props) =>
        props.$closing
            ? css`
                  ${maskOut} ${CLOSE_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
              `
            : css`
                  ${maskIn} 210ms ease-out both
              `};

    html[data-luminol-mode='light'] & {
        background: rgba(15, 23, 42, 0.42);
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const Surface = styled.div<{ $closing: boolean; $maxWidth?: string }>`
    position: relative;
    width: min(${(props) => props.$maxWidth || '560px'}, 100%);
    margin: auto 0;
    padding: 20px;

    @media (max-width: 640px) {
        padding: 16px;
    }
    box-sizing: border-box;
    background: var(--luminol-elevated, #121212);
    border: 1px solid var(--luminol-border-subtle, #222222);
    border-radius: 12px;
    box-shadow: 0 22px 54px rgba(0, 0, 0, 0.35);
    color: var(--luminol-text, #ededed);
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    backface-visibility: hidden;
    will-change: transform, opacity;
    animation: ${(props) =>
        props.$closing
            ? css`
                  ${cardOut} ${CLOSE_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
              `
            : css`
                  ${cardIn} 220ms cubic-bezier(0.16, 1, 0.3, 1) both
              `};

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const CloseBtn = styled.button`
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--luminol-text-muted, #8a8a8a);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, color 140ms ease;

    &:hover,
    &:focus-visible {
        background: var(--luminol-hover, #202020);
        color: var(--luminol-text, #ededed);
        outline: none;
    }
`;

const Modal: React.FC<ModalProps> = ({
    visible,
    dismissable = true,
    closeOnEscape = true,
    closeOnBackground = true,
    showSpinnerOverlay,
    maxWidth,
    top = true,
    onDismissed,
    children,
}) => {
    const accountAppearance = useAccountAppearance();
    const [mounted, setMounted] = useState(visible);
    const [closing, setClosing] = useState(false);
    const mountedRef = useRef(visible);
    const closingRef = useRef(false);
    const closeTimerRef = useRef<number | null>(null);
    const onDismissedRef = useRef(onDismissed);
    onDismissedRef.current = onDismissed;
    mountedRef.current = mounted;
    closingRef.current = closing;

    const canClose = Boolean(dismissable && !showSpinnerOverlay);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    const triggerAnimatedClose = useCallback(() => {
        if (closingRef.current) return;
        clearCloseTimer();
        closingRef.current = true;
        setClosing(true);
        closeTimerRef.current = window.setTimeout(() => {
            closeTimerRef.current = null;
            mountedRef.current = false;
            closingRef.current = false;
            setMounted(false);
            setClosing(false);
            onDismissedRef.current();
        }, CLOSE_MS);
    }, [clearCloseTimer]);

    useEffect(() => {
        if (visible) {
            clearCloseTimer();
            closingRef.current = false;
            mountedRef.current = true;
            setClosing(false);
            setMounted(true);
            return;
        }

        if (mountedRef.current && !closingRef.current) {
            triggerAnimatedClose();
        }
    }, [visible, clearCloseTimer, triggerAnimatedClose]);

    useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

    useEffect(() => {
        if (!mounted || closing || !closeOnEscape || !canClose) return undefined;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                triggerAnimatedClose();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [mounted, closing, closeOnEscape, canClose, triggerAnimatedClose]);

    useEffect(() => {
        if (!mounted) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [mounted]);

    if (!mounted || typeof document === 'undefined') return null;

    return createPortal(
        <ModalMask
            $closing={closing}
            $top={top}
            className={accountAppearance ? 'luminol-account-overlay' : undefined}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && closeOnBackground && canClose) {
                    triggerAnimatedClose();
                }
            }}
        >
            <Surface
                role={'dialog'}
                aria-modal={'true'}
                $closing={closing}
                $maxWidth={maxWidth}
                className={'luminol-modal'}
            >
                {canClose && (
                    <CloseBtn
                        type={'button'}
                        aria-label={'Close modal'}
                        data-luminol-ripple='false'
                        onClick={triggerAnimatedClose}
                    >
                        <LuminolIcon icon={X} size={16} reducedMotion={'always'} />
                    </CloseBtn>
                )}
                <div className={'luminol-modal__body'}>
                    {children}
                    {showSpinnerOverlay && (
                        <div className={'luminol-modal__loading'}>
                            <Spinner size={Spinner.Size.BASE} />
                        </div>
                    )}
                </div>
            </Surface>
        </ModalMask>,
        document.body
    );
};

const PortaledModal: React.FC<ModalProps> = (props) => <Modal {...props} />;

export default PortaledModal;
