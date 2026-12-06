import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import copy from 'copy-to-clipboard';
import { Check } from 'lucide';
import styled, { css, keyframes } from 'styled-components/macro';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    value: string;
    copyValue?: string;
    asInput?: boolean;
    className?: string;
}

const TOAST_STAY_MS = 2000;
const TOAST_EXIT_MS = 200;

const randomInt = (min: number, max: number): number => {
    const span = max - min + 1;
    if (span <= 1) return min;

    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        return min + (buf[0] % span);
    }

    return min + Math.floor(Math.random() * span);
};

const randomDifferentInt = (min: number, max: number, exclude: number): number => {
    if (max <= min) return min;
    let candidate = randomInt(min, max);
    if (candidate === exclude) {
        candidate = min + ((candidate - min + 1) % (max - min + 1));
    }
    return candidate;
};

const maskIPv4 = (ipStr: string): string => {
    const parts = ipStr.split('.');
    return parts
        .map((part, idx) => {
            const orig = Number(part);
            const len = part.length;
            if (len === 1) {
                return String(randomDifferentInt(idx === 0 ? 1 : 0, 9, orig));
            }
            if (len === 2) {
                return String(randomDifferentInt(10, 99, orig));
            }
            let next = randomDifferentInt(100, 254, orig);
            if (idx === 0 && next === 127) {
                next = 128;
            }
            return String(next);
        })
        .join('.');
};

const maskPort = (portStr: string): string => {
    const orig = Number(portStr);
    const len = portStr.length;
    if (len <= 2) return String(randomDifferentInt(10, 99, orig));
    if (len === 3) return String(randomDifferentInt(100, 999, orig));
    if (len === 4) return String(randomDifferentInt(1024, 9999, orig));
    return String(randomDifferentInt(10000, 65535, orig));
};

const ALPHA_LOWER = 'abcdefghjkmnpqrstuvwxyz';
const ALPHA_UPPER = 'ABCDEFGHJKMNPQRSTUVWXYZ';

const maskGenericHost = (input: string): string => {
    let out = '';
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch >= '0' && ch <= '9') {
            out += String(randomDifferentInt(0, 9, Number(ch)));
        } else if (ch >= 'a' && ch <= 'z') {
            const idx = ALPHA_LOWER.indexOf(ch);
            const pick = randomDifferentInt(0, ALPHA_LOWER.length - 1, idx >= 0 ? idx : 0);
            out += ALPHA_LOWER[pick];
        } else if (ch >= 'A' && ch <= 'Z') {
            const idx = ALPHA_UPPER.indexOf(ch);
            const pick = randomDifferentInt(0, ALPHA_UPPER.length - 1, idx >= 0 ? idx : 0);
            out += ALPHA_UPPER[pick];
        } else {
            out += ch;
        }
    }
    return out;
};

export const generateDecoyAddress = (raw: string): string => {
    if (!raw || raw === 'n/a') return raw;

    const protoMatch = raw.match(/^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)(.*)$/);
    const prefix = protoMatch ? protoMatch[1] : '';
    const rest = protoMatch ? protoMatch[2] : raw;

    const ipv4PortMatch = rest.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/);
    if (ipv4PortMatch) {
        const fakeIp = maskIPv4(ipv4PortMatch[1]);
        const fakePort = ipv4PortMatch[2] ? `:${maskPort(ipv4PortMatch[2])}` : '';
        return `${prefix}${fakeIp}${fakePort}`;
    }

    const hostPortMatch = rest.match(/^([^:]+):(\d{1,5})$/);
    if (hostPortMatch) {
        return `${prefix}${maskGenericHost(hostPortMatch[1])}:${maskPort(hostPortMatch[2])}`;
    }

    return `${prefix}${maskGenericHost(rest)}`;
};

const unblurAnim = keyframes`
    from {
        filter: blur(3.8px);
        text-shadow: 0 0 6px currentColor;
        opacity: 0.7;
    }
    to {
        filter: blur(0px);
        text-shadow: 0 0 0px transparent;
        opacity: 1;
    }
`;

const reblurAnim = keyframes`
    from {
        filter: blur(0px);
        text-shadow: 0 0 0px transparent;
        opacity: 1;
    }
    to {
        filter: blur(3.8px);
        text-shadow: 0 0 6px currentColor;
        opacity: 0.72;
    }
`;

const toastEnter = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 12px, 0) scale(0.95);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const toastExit = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 10px, 0) scale(0.96);
    }
`;

const InlineToken = styled.span<{ $revealed: boolean; $copied: boolean; $animateBlur: boolean }>`
    display: inline-block;
    max-width: 100%;
    padding: 4px 9px;
    margin: -4px -9px;
    overflow: visible;
    white-space: nowrap;
    vertical-align: baseline;
    cursor: pointer;
    border-radius: 6px;
    -webkit-tap-highlight-color: transparent;
    will-change: filter, opacity;
    transition: color 160ms ease, filter 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease, text-shadow 220ms ease;

    ${(props) =>
        !props.$revealed
            ? css`
                  filter: blur(3.8px);
                  text-shadow: 0 0 6px currentColor;
                  opacity: 0.72;
                  user-select: none;
                  animation: ${props.$animateBlur
                      ? css`
                            ${reblurAnim} 230ms cubic-bezier(0.22, 1, 0.36, 1) both
                        `
                      : 'none'};
              `
            : css`
                  filter: blur(0px);
                  text-shadow: 0 0 0px transparent;
                  opacity: 1;
                  color: ${props.$copied ? 'var(--luminol-primary-light)' : 'inherit'};
                  animation: ${unblurAnim} 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
              `}

    @media (prefers-reduced-motion: reduce) {
        animation: none;
        transition: none;
    }
`;

const InputShell = styled.div<{ $copied: boolean }>`
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 38px;
    padding: 0 12px;
    box-sizing: border-box;
    background: var(--luminol-control, #1f1f1f);
    border: 1px solid ${(props) => (props.$copied ? 'var(--luminol-primary)' : 'var(--luminol-border, #2e2e2e)')};
    border-radius: 8px;
    color: var(--luminol-text, #ededed);
    font-size: 14px;
    line-height: 20px;
    cursor: pointer;
    overflow: hidden;
    -webkit-tap-highlight-color: transparent;
    transition: border-color 150ms ease;

    &:hover {
        border-color: rgba(var(--luminol-primary-rgb), 0.65);
    }

    &:focus-visible {
        outline: none;
        border-color: var(--luminol-primary);
    }
`;

const ToastCornerLayer = styled.div`
    position: fixed;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 1410;
    display: flex;
    justify-content: flex-end;
    max-width: calc(100vw - 32px);
    pointer-events: none;
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);
`;

const toastBarShrink = keyframes`
    from {
        transform: scaleX(1);
    }
    to {
        transform: scaleX(0);
    }
`;

const ToastCard = styled.div<{ $closing: boolean }>`
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 12px;
    width: min(304px, calc(100vw - 32px));
    padding: 13px 15px;
    background: var(--luminol-elevated, #202020);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 13px;
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.48), 0 4px 12px rgba(0, 0, 0, 0.28);
    color: var(--luminol-text, #f0f0f0);
    pointer-events: none;
    animation: ${(props) =>
        props.$closing
            ? css`
                  ${toastExit} ${TOAST_EXIT_MS}ms cubic-bezier(0.4, 0, 1, 1) both
              `
            : css`
                  ${toastEnter} 230ms cubic-bezier(0.16, 1, 0.3, 1) both
              `};

    html[data-luminol-mode='light'] & {
        box-shadow: 0 18px 42px rgba(15, 23, 42, 0.13), 0 4px 12px rgba(15, 23, 42, 0.06);
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-bg);
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow, 0 24px 54px rgba(0, 0, 0, 0.48));
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
        backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const ToastBadge = styled.span`
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    flex: none;
    border-radius: 9px;
    background: rgba(16, 185, 129, 0.14);
    color: #10b981;
`;

const ToastBody = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
`;

const ToastTitle = styled.span`
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #f0f0f0);
`;

const ToastText = styled.span`
    min-width: 0;
    font-size: 12px;
    line-height: 1.35;
    color: var(--luminol-text-secondary, #b0b0b0);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const ToastCountdownTrack = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    overflow: hidden;
`;

const ToastCountdownBar = styled.div`
    width: 100%;
    height: 100%;
    background: #10b981;
    opacity: 0.85;
    transform-origin: left center;
    animation: ${toastBarShrink} ${TOAST_STAY_MS}ms linear forwards;
`;

export const CopyToast: React.FC<{ visible: boolean; message: string; seq?: number }> = ({
    visible,
    message,
    seq = 0,
}) => {
    const [mounted, setMounted] = useState(visible);
    const [closing, setClosing] = useState(false);
    const exitTimerRef = useRef<number | null>(null);

    useEffect(() => {
        if (exitTimerRef.current !== null) {
            window.clearTimeout(exitTimerRef.current);
            exitTimerRef.current = null;
        }

        if (visible) {
            setClosing(false);
            setMounted(true);
            return undefined;
        }

        if (!mounted) return undefined;

        setClosing(true);
        exitTimerRef.current = window.setTimeout(() => {
            setMounted(false);
            setClosing(false);
            exitTimerRef.current = null;
        }, TOAST_EXIT_MS);

        return () => {
            if (exitTimerRef.current !== null) {
                window.clearTimeout(exitTimerRef.current);
                exitTimerRef.current = null;
            }
        };
    }, [visible]);

    if (!mounted || typeof document === 'undefined') return null;

    return createPortal(
        <ToastCornerLayer>
            <ToastCard role={'status'} aria-live={'polite'} $closing={closing}>
                <ToastBadge aria-hidden={'true'}>
                    <LuminolIcon icon={Check} size={17} reducedMotion={'always'} />
                </ToastBadge>
                <ToastBody>
                    <ToastTitle>Copied</ToastTitle>
                    <ToastText>{message}</ToastText>
                </ToastBody>
                <ToastCountdownTrack aria-hidden={'true'}>
                    <ToastCountdownBar key={seq} />
                </ToastCountdownTrack>
            </ToastCard>
        </ToastCornerLayer>,
        document.body
    );
};

export const useSensitiveIpController = (value: string, copyValue?: string) => {
    const [revealed, setRevealed] = useState(false);
    const [hasToggled, setHasToggled] = useState(false);
    const [decoySeed, setDecoySeed] = useState(0);
    const [copied, setCopied] = useState(false);
    const [copySeq, setCopySeq] = useState(0);
    const lastRevealedTapRef = useRef<number>(0);
    const pendingCopyTimerRef = useRef<number | null>(null);

    const clearPendingCopy = useCallback(() => {
        if (pendingCopyTimerRef.current !== null) {
            window.clearTimeout(pendingCopyTimerRef.current);
            pendingCopyTimerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearPendingCopy(), [clearPendingCopy]);

    useEffect(() => {
        clearPendingCopy();
        lastRevealedTapRef.current = 0;
        setRevealed(false);
        setHasToggled(false);
        setCopied(false);
    }, [value, clearPendingCopy]);

    useEffect(() => {
        if (!copied) return undefined;
        const timer = window.setTimeout(() => setCopied(false), TOAST_STAY_MS);
        return () => window.clearTimeout(timer);
    }, [copied, copySeq]);

    const decoy = useMemo(() => generateDecoyAddress(value), [value, decoySeed]);

    const trigger = useCallback(
        (event?: React.MouseEvent | React.KeyboardEvent) => {
            if (event) {
                event.preventDefault();
                event.stopPropagation();
            }

            if (!value || value === 'n/a') return;

            if (!revealed) {
                clearPendingCopy();
                lastRevealedTapRef.current = 0;
                setHasToggled(true);
                setRevealed(true);
                return;
            }

            const now = Date.now();
            if (lastRevealedTapRef.current > 0 && now - lastRevealedTapRef.current <= 1000) {
                clearPendingCopy();
                lastRevealedTapRef.current = 0;
                setCopied(false);
                setDecoySeed((s) => s + 1);
                setHasToggled(true);
                setRevealed(false);
                return;
            }

            lastRevealedTapRef.current = now;
            clearPendingCopy();
            const textToCopy = copyValue ?? value;
            pendingCopyTimerRef.current = window.setTimeout(() => {
                pendingCopyTimerRef.current = null;
                copy(textToCopy);
                setCopied(true);
                setCopySeq((n) => n + 1);
            }, 220);
        },
        [clearPendingCopy, copyValue, revealed, value]
    );

    return {
        revealed,
        hasToggled,
        copied,
        copySeq,
        displayValue: revealed ? value : decoy,
        targetCopy: copyValue ?? value,
        trigger,
    };
};

const SensitiveIp: React.FC<Props> = ({ value, copyValue, asInput = false, className }) => {
    const { revealed, hasToggled, copied, copySeq, displayValue, targetCopy, trigger } = useSensitiveIpController(
        value,
        copyValue
    );

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
            trigger(event);
        }
    };

    const hint = !revealed ? 'Click to reveal IP' : 'Click to copy · Double-click to hide';

    return (
        <>
            <CopyToast visible={copied} seq={copySeq} message={`Copied "${targetCopy}" to clipboard.`} />
            {asInput ? (
                <InputShell
                    role={'button'}
                    tabIndex={0}
                    title={hint}
                    aria-label={hint}
                    $copied={copied}
                    className={className}
                    data-luminol-ripple='false'
                    onClick={trigger}
                    onKeyDown={onKeyDown}
                >
                    <InlineToken $revealed={revealed} $copied={copied} $animateBlur={hasToggled}>
                        {displayValue}
                    </InlineToken>
                </InputShell>
            ) : (
                <InlineToken
                    role={'button'}
                    tabIndex={0}
                    title={hint}
                    aria-label={hint}
                    $revealed={revealed}
                    $copied={copied}
                    $animateBlur={hasToggled}
                    className={className}
                    data-luminol-ripple='false'
                    onClick={trigger}
                    onKeyDown={onKeyDown}
                >
                    {displayValue}
                </InlineToken>
            )}
        </>
    );
};

export default SensitiveIp;
