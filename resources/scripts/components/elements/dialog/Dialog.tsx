import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide';
import styled, { css, keyframes } from 'styled-components/macro';
import { DialogContext, IconPosition, RenderDialogProps } from './';
import { useAccountAppearance } from '@/components/dashboard/AccountAppearance';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const CLOSE_MS = 180;

const maskIn = keyframes`
    from { opacity: 0; }
    to { opacity: 1; }
`;

const maskOut = keyframes`
    from { opacity: 1; }
    to { opacity: 0; }
`;

const dialogIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 12px, 0) scale(0.96);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const dialogOut = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 10px, 0) scale(0.96);
    }
`;

const Backdrop = styled.div<{ $closing: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 1060;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.32) transparent;
    padding: 18px 12px;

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

const Card = styled.div<{ $closing: boolean; $account: boolean }>`
    position: relative;
    width: min(468px, 100%);
    margin: auto 0;
    padding: 20px;

    @media (max-width: 640px) {
        padding: 16px;
    }
    box-sizing: border-box;
    background: var(--luminol-elevated, #121212);
    border: 1px solid var(--luminol-border-subtle, #222222);
    border-radius: 12px;
    box-shadow: 0 22px 54px rgba(0, 0, 0, 0.36);
    color: var(--luminol-text, #ededed);
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    backface-visibility: hidden;
    will-change: transform, opacity;
    animation: ${(props) =>
        props.$closing
            ? css`
                  ${dialogOut} ${CLOSE_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
              `
            : css`
                  ${dialogIn} 220ms cubic-bezier(0.16, 1, 0.3, 1) both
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

const Header = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin: 0 28px 14px 0;

    h4 {
        margin: 0;
        color: var(--luminol-text, #f0f0f0);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 3px 0 0;
        color: var(--luminol-text-secondary, #9ca3af);
        font-size: 13px;
        line-height: 18px;
    }
`;

const FooterWrap = styled.div`
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #202020);
`;

export default ({
    open,
    title,
    description,
    onClose,
    hideCloseIcon,
    preventExternalClose,
    children,
}: RenderDialogProps) => {
    const accountAppearance = useAccountAppearance();
    const [icon, setIcon] = useState<React.ReactNode>();
    const [footer, setFooter] = useState<React.ReactNode>();
    const [iconPosition, setIconPosition] = useState<IconPosition>('title');

    const [mounted, setMounted] = useState(open);
    const [closing, setClosing] = useState(false);
    const mountedRef = useRef(open);
    const closingRef = useRef(false);
    const closeTimerRef = useRef<number | null>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    mountedRef.current = mounted;
    closingRef.current = closing;

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    const triggerExternalClose = useCallback(() => {
        if (preventExternalClose || closingRef.current) return;
        onCloseRef.current();
    }, [preventExternalClose]);

    useEffect(() => {
        if (open) {
            clearCloseTimer();
            closingRef.current = false;
            mountedRef.current = true;
            setClosing(false);
            setMounted(true);
            return;
        }

        if (mountedRef.current && !closingRef.current) {
            clearCloseTimer();
            closingRef.current = true;
            setClosing(true);
            closeTimerRef.current = window.setTimeout(() => {
                closeTimerRef.current = null;
                mountedRef.current = false;
                closingRef.current = false;
                setMounted(false);
                setClosing(false);
            }, CLOSE_MS);
        }
    }, [open, clearCloseTimer]);

    useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

    useEffect(() => {
        if (!mounted || closing || preventExternalClose) return undefined;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                triggerExternalClose();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [mounted, closing, preventExternalClose, triggerExternalClose]);

    useEffect(() => {
        if (!mounted) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [mounted]);

    if (!mounted || typeof document === 'undefined') return null;

    return (
        <DialogContext.Provider value={{ setIcon, setFooter, setIconPosition }}>
            {createPortal(
                <Backdrop
                    $closing={closing}
                    className={accountAppearance ? 'luminol-account-overlay' : undefined}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            triggerExternalClose();
                        }
                    }}
                >
                    <Card
                        role={'dialog'}
                        aria-modal={'true'}
                        $closing={closing}
                        $account={accountAppearance}
                        className={'luminol-dialog'}
                    >
                        {!hideCloseIcon && (
                            <CloseBtn
                                type={'button'}
                                aria-label={'Close dialog'}
                                data-luminol-ripple='false'
                                onClick={() => onCloseRef.current()}
                            >
                                <LuminolIcon icon={X} size={16} reducedMotion={'always'} />
                            </CloseBtn>
                        )}
                        {title && (
                            <Header className={'luminol-dialog__title'}>
                                {iconPosition === 'title' && icon}
                                <div>
                                    <h4>{title}</h4>
                                    {description && <p>{description}</p>}
                                </div>
                            </Header>
                        )}
                        <div className={'luminol-dialog__content'}>
                            {iconPosition === 'container' && icon}
                            {children}
                        </div>
                        {footer && <FooterWrap>{footer}</FooterWrap>}
                    </Card>
                </Backdrop>,
                document.body
            )}
        </DialogContext.Provider>
    );
};
