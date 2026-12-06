import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components/macro';
import { Actions, useStoreActions, useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { FlashMessage } from '@/state/flashes';
import { FlashMessageType } from '@/components/MessageBox';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';

const AUTO_SUCCESS_MS = 3600;
const AUTO_ERROR_MS = 6000;
const EXIT_MS = 185;

const cardEnter = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 10px, 0) scale(0.96);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const cardExit = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 6px, 0) scale(0.96);
    }
`;

const countdownShrink = keyframes`
    from {
        transform: scaleX(1);
    }
    to {
        transform: scaleX(0);
    }
`;

const drawStroke = keyframes`
    from {
        stroke-dashoffset: 32;
    }
    to {
        stroke-dashoffset: 0;
    }
`;

const CornerViewport = styled.div`
    position: fixed;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 1400;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 10px;
    max-width: calc(100vw - 32px);
    pointer-events: none;
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);
`;

const NotifCard = styled.div<{ $closing: boolean; $clickable: boolean }>`
    position: relative;
    pointer-events: auto;
    width: min(324px, calc(100vw - 32px));
    padding: 13px 14px;
    border-radius: 13px;
    overflow: hidden;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 12px;
    background: var(--luminol-elevated, #202020);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.48), 0 4px 12px rgba(0, 0, 0, 0.28);
    color: var(--luminol-text, #f0f0f0);
    cursor: ${(p) => (p.$clickable ? 'pointer' : 'default')};
    animation: ${(p) =>
        p.$closing
            ? css`
                  ${cardExit} ${EXIT_MS}ms cubic-bezier(0.4, 0, 1, 1) both
              `
            : css`
                  ${cardEnter} 230ms cubic-bezier(0.16, 1, 0.3, 1) both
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

const IconBox = styled.div<{ $type: FlashMessageType }>`
    width: 36px;
    height: 36px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex-shrink: 0;

    svg {
        width: 19px;
        height: 19px;
        stroke-width: 2.1;
    }

    svg .anim-draw {
        stroke-dasharray: 32;
        stroke-dashoffset: 0;
        animation: ${drawStroke} 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    ${(p) =>
        p.$type === 'success'
            ? css`
                  background: rgba(16, 185, 129, 0.14);
                  color: #10b981;
              `
            : p.$type === 'warning'
            ? css`
                  background: rgba(245, 158, 11, 0.14);
                  color: #f59e0b;
              `
            : p.$type === 'error'
            ? css`
                  background: rgba(244, 63, 94, 0.14);
                  color: #f43f5e;
              `
            : css`
                  background: rgba(51, 153, 255, 0.14);
                  color: #3399ff;
              `}
`;

const TextGroup = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
`;

const Title = styled.p`
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #f0f0f0);
`;

const Description = styled.p`
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
    color: var(--luminol-text-secondary, #b0b0b0);
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
`;

const DismissButton = styled.button`
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    padding: 0;
    margin-right: -3px;
    border: 0;
    border-radius: 7px;
    background: var(--luminol-glass-hover, rgba(255, 255, 255, 0.07));
    color: var(--luminol-text-secondary, #a3a3a3);
    cursor: pointer;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, color 140ms ease, transform 120ms ease;

    &:hover {
        background: var(--luminol-glass-active, rgba(255, 255, 255, 0.12));
        color: var(--luminol-text, #ffffff);
    }

    &:active {
        transform: scale(0.94);
    }

    svg {
        width: 14px;
        height: 14px;
    }
`;

const CountdownTrack = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background: transparent;
    overflow: hidden;
    pointer-events: none;
`;

const CountdownBar = styled.div<{ $type: FlashMessageType; $durationMs: number }>`
    width: 100%;
    height: 100%;
    transform-origin: left center;
    opacity: 0.85;
    background: ${(p) =>
        p.$type === 'success'
            ? '#10b981'
            : p.$type === 'warning'
            ? '#f59e0b'
            : p.$type === 'error'
            ? '#f43f5e'
            : '#3399ff'};
    animation: ${countdownShrink} ${(p) => p.$durationMs}ms linear forwards;
`;

const defaultTitleForType = (type: FlashMessageType): string => {
    switch (type) {
        case 'success':
            return 'Success';
        case 'warning':
            return 'Warning';
        case 'error':
            return 'Error';
        default:
            return 'Notification';
    }
};

const TypeSvg: React.FC<{ type: FlashMessageType }> = ({ type }) => {
    switch (type) {
        case 'success':
            return (
                <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeLinecap={'round'} strokeLinejoin={'round'}>
                    <path className={'anim-draw'} d={'M20 6 9 17l-5-5'} />
                </svg>
            );
        case 'warning':
            return (
                <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeLinecap={'round'} strokeLinejoin={'round'}>
                    <path className={'anim-draw'} d={'M12 9v4'} />
                    <path d={'M12 17h.01'} />
                    <path d={'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'} />
                </svg>
            );
        case 'error':
            return (
                <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeLinecap={'round'} strokeLinejoin={'round'}>
                    <path className={'anim-draw'} d={'M18 6 6 18'} />
                    <path className={'anim-draw'} d={'m6 6 12 12'} />
                </svg>
            );
        default:
            return (
                <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeLinecap={'round'} strokeLinejoin={'round'}>
                    <circle cx={'12'} cy={'12'} r={'9'} />
                    <path d={'M12 16v-4'} />
                    <path d={'M12 8h.01'} />
                </svg>
            );
    }
};

interface NotificationItemProps {
    flash: FlashMessage & { id: string };
    keepErrorsUntilDismissed: boolean;
    closing: boolean;
    onRequestDismiss: (id: string) => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
    flash,
    keepErrorsUntilDismissed,
    closing,
    onRequestDismiss,
}) => {
    const type: FlashMessageType = flash.type || 'info';
    const isErrorOrWarning = type === 'error' || type === 'warning';
    const manualOnly = isErrorOrWarning && keepErrorsUntilDismissed;
    const durationMs = isErrorOrWarning ? AUTO_ERROR_MS : AUTO_SUCCESS_MS;

    useEffect(() => {
        if (manualOnly || closing) return undefined;
        const timer = window.setTimeout(() => {
            onRequestDismiss(flash.id);
        }, durationMs);
        return () => window.clearTimeout(timer);
    }, [flash.id, manualOnly, durationMs, closing, onRequestDismiss]);

    const title = flash.title || defaultTitleForType(type);

    return (
        <NotifCard
            role={isErrorOrWarning ? 'alert' : 'status'}
            aria-live={isErrorOrWarning ? 'assertive' : 'polite'}
            $closing={closing}
            $clickable={!manualOnly}
            onClick={!manualOnly ? () => onRequestDismiss(flash.id) : undefined}
        >
            <IconBox $type={type} aria-hidden={'true'}>
                <TypeSvg type={type} />
            </IconBox>
            <TextGroup>
                <Title>{title}</Title>
                <Description>{flash.message}</Description>
            </TextGroup>
            {manualOnly && (
                <DismissButton
                    type={'button'}
                    aria-label={'Dismiss notification'}
                    data-luminol-ripple='false'
                    onClick={(e) => {
                        e.stopPropagation();
                        onRequestDismiss(flash.id);
                    }}
                >
                    <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeWidth={'2'} strokeLinecap={'round'} strokeLinejoin={'round'}>
                        <path d={'M18 6 6 18'} />
                        <path d={'m6 6 12 12'} />
                    </svg>
                </DismissButton>
            )}
            {!manualOnly && (
                <CountdownTrack aria-hidden={'true'}>
                    <CountdownBar $type={type} $durationMs={durationMs} />
                </CountdownTrack>
            )}
        </NotifCard>
    );
};

interface DisplayEntry {
    flash: FlashMessage & { id: string };
    closing: boolean;
}

const LuminolNotificationCenter: React.FC = () => {
    const { preferences } = useLuminolPreferences();
    const storeFlashes = useStoreState((state: ApplicationStore) => state.flashes.items);
    const dismissFlash = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes.dismissFlash);

    const [entries, setEntries] = useState<DisplayEntry[]>([]);
    const exitTimersRef = useRef<Record<string, number>>({});

    useEffect(() => {
        const activeIds = new Set<string>();
        const normalized: Array<FlashMessage & { id: string }> = storeFlashes.map((f, idx) => {
            const id = f.id || `lm-fallback-${idx}-${f.type}-${f.message}`;
            activeIds.add(id);
            return { ...f, id };
        });

        setEntries((prev) => {
            const prevMap = new Map(prev.map((e) => [e.flash.id, e]));
            const next: DisplayEntry[] = [];

            // Keep existing order + mark removed store items as closing
            prev.forEach((entry) => {
                if (activeIds.has(entry.flash.id)) {
                    const updated = normalized.find((n) => n.id === entry.flash.id)!;
                    next.push({ flash: updated, closing: entry.closing });
                } else if (!entry.closing) {
                    next.push({ ...entry, closing: true });
                    if (!exitTimersRef.current[entry.flash.id]) {
                        exitTimersRef.current[entry.flash.id] = window.setTimeout(() => {
                            delete exitTimersRef.current[entry.flash.id];
                            setEntries((curr) => curr.filter((x) => x.flash.id !== entry.flash.id));
                        }, EXIT_MS);
                    }
                } else {
                    next.push(entry);
                }
            });

            // Append newly added flashes
            normalized.forEach((item) => {
                if (!prevMap.has(item.id)) {
                    next.push({ flash: item, closing: false });
                }
            });

            return next;
        });
    }, [storeFlashes]);

    useEffect(
        () => () => {
            Object.values(exitTimersRef.current).forEach((t) => window.clearTimeout(t));
            exitTimersRef.current = {};
        },
        []
    );

    const handleRequestDismiss = useCallback(
        (id: string) => {
            setEntries((prev) => prev.map((e) => (e.flash.id === id ? { ...e, closing: true } : e)));
            if (!exitTimersRef.current[id]) {
                exitTimersRef.current[id] = window.setTimeout(() => {
                    delete exitTimersRef.current[id];
                    dismissFlash(id);
                    setEntries((curr) => curr.filter((x) => x.flash.id !== id));
                }, EXIT_MS);
            }
        },
        [dismissFlash]
    );

    if (!entries.length || typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <CornerViewport>
            {entries.map((entry) => (
                <NotificationItem
                    key={entry.flash.id}
                    flash={entry.flash}
                    keepErrorsUntilDismissed={preferences.keepErrorsUntilDismissed}
                    closing={entry.closing}
                    onRequestDismiss={handleRequestDismiss}
                />
            ))}
        </CornerViewport>,
        document.body
    );
};

export default LuminolNotificationCenter;
