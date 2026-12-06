import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components/macro';
import { Loader2, RefreshCw, WifiOff } from 'lucide';
import { Websocket } from '@/plugins/Websocket';
import { ServerContext } from '@/state/server';
import getWebsocketToken from '@/api/server/getWebsocketToken';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const reconnectErrors = ['jwt: exp claim is invalid', 'jwt: created too far in past (denylist)'];

type SocketIssueState = '' | 'connecting' | string;
type TopLinePhase = 'idle' | 'error-loop' | 'green-sweep' | 'green-fade';

const redLoopAnim = keyframes`
    0% {
        transform: translate3d(-100%, 0, 0) scaleX(0.45);
    }
    50% {
        transform: translate3d(95%, 0, 0) scaleX(0.85);
    }
    100% {
        transform: translate3d(310%, 0, 0) scaleX(0.45);
    }
`;

const greenSweepAnim = keyframes`
    0% {
        transform: scaleX(0.06);
    }
    100% {
        transform: scaleX(1);
    }
`;

const spin360 = keyframes`
    to {
        transform: rotate(360deg);
    }
`;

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

const TopSocketRail = styled.div<{ $phase: TopLinePhase }>`
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    z-index: 9998;
    overflow: hidden;
    pointer-events: none;
    background: ${(p) => (p.$phase === 'error-loop' ? 'rgba(244, 63, 94, 0.16)' : 'transparent')};
    opacity: ${(p) => (p.$phase === 'idle' || p.$phase === 'green-fade' ? 0 : 1)};
    transition: opacity 260ms ease, background-color 200ms ease;
`;

const TopRedRunner = styled.div`
    width: 34%;
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent 0%, #f43f5e 35%, #fb7185 70%, transparent 100%);
    will-change: transform;
    animation: ${redLoopAnim} 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
`;

const TopGreenFill = styled.div`
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, #10b981 0%, #22c55e 65%, #4ade80 100%);
    transform-origin: left center;
    will-change: transform;
    animation: ${greenSweepAnim} 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
`;

const CornerDock = styled.div`
    position: fixed;
    right: 16px;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 1395;
    max-width: calc(100vw - 32px);
    pointer-events: none;
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);
`;

const StatusCard = styled.div<{ $closing: boolean }>`
    position: relative;
    pointer-events: auto;
    width: min(332px, calc(100vw - 32px));
    padding: 13px 14px;
    border-radius: 13px;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--luminol-elevated, #202020);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.48), 0 4px 12px rgba(0, 0, 0, 0.28);
    color: var(--luminol-text, #f0f0f0);
    animation: ${(p) =>
        p.$closing
            ? css`
                  ${cardExit} 185ms cubic-bezier(0.4, 0, 1, 1) both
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

const IconBadge = styled.div<{ $reconnecting: boolean }>`
    width: 36px;
    height: 36px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    background: ${(p) => (p.$reconnecting ? 'rgba(245, 158, 11, 0.14)' : 'rgba(244, 63, 94, 0.14)')};
    color: ${(p) => (p.$reconnecting ? '#f59e0b' : '#f43f5e')};

    .spin-icon {
        animation: ${spin360} 0.95s linear infinite;
    }
`;

const TextStack = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
`;

const CardTitle = styled.p`
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #f0f0f0);
`;

const CardDesc = styled.p`
    margin: 0;
    font-size: 12px;
    line-height: 1.38;
    color: var(--luminol-text-secondary, #b0b0b0);
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
`;

const RetryBtn = styled.button`
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    height: 28px;
    padding: 0 9px;
    border: 0;
    border-radius: 7px;
    background: var(--luminol-glass-hover, rgba(255, 255, 255, 0.08));
    color: var(--luminol-text, #f0f0f0);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, transform 120ms ease;

    &:hover {
        background: var(--luminol-glass-active, rgba(255, 255, 255, 0.14));
    }

    &:active {
        transform: scale(0.95);
    }
`;

export default () => {
    const updatingTokenRef = useRef(false);
    const retryTimerRef = useRef<number | null>(null);
    const greenTimersRef = useRef<number[]>([]);
    const cardExitTimerRef = useRef<number | null>(null);
    const greenSeqRef = useRef(0);

    const [error, setError] = useState<SocketIssueState>('');
    const [cardMounted, setCardMounted] = useState(false);
    const [cardClosing, setCardClosing] = useState(false);
    const [displayedError, setDisplayedError] = useState<SocketIssueState>('');
    const [linePhase, setLinePhase] = useState<TopLinePhase>('idle');
    const [greenSeq, setGreenSeq] = useState(0);

    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const setServerStatus = ServerContext.useStoreActions((actions) => actions.status.setServerStatus);
    const { setInstance, setConnectionState } = ServerContext.useStoreActions((actions) => actions.socket);

    const clearGreenTimers = useCallback(() => {
        greenTimersRef.current.forEach((id) => window.clearTimeout(id));
        greenTimersRef.current = [];
    }, []);

    const clearRetryTimer = useCallback(() => {
        if (retryTimerRef.current !== null) {
            window.clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
        }
    }, []);

    const triggerGreenSweep = useCallback(() => {
        clearGreenTimers();
        greenSeqRef.current += 1;
        setGreenSeq(greenSeqRef.current);
        setLinePhase('green-sweep');

        const t1 = window.setTimeout(() => {
            setLinePhase('green-fade');
        }, 560);
        const t2 = window.setTimeout(() => {
            setLinePhase('idle');
        }, 840);
        greenTimersRef.current = [t1, t2];
    }, [clearGreenTimers]);

    const updateToken = useCallback((serverUuid: string, socket: Websocket) => {
        if (updatingTokenRef.current) return;

        updatingTokenRef.current = true;
        getWebsocketToken(serverUuid)
            .then((data) => socket.setToken(data.token, true))
            .catch((err) => console.error(err))
            .then(() => {
                updatingTokenRef.current = false;
            });
    }, []);

    const connect = useCallback(
        (serverUuid: string) => {
            clearRetryTimer();
            const socket = new Websocket();

            socket.on('auth success', () => {
                clearRetryTimer();
                setConnectionState(true);
                setError('');
                triggerGreenSweep();
            });

            socket.on('SOCKET_CLOSE', () => {
                setConnectionState(false);
            });

            socket.on('SOCKET_CONNECT_ERROR', () => {
                setConnectionState(false);
                clearGreenTimers();
                setLinePhase('error-loop');
                setError('Unable to reach the node daemon after multiple attempts.');
            });

            socket.on('SOCKET_ERROR', () => {
                setConnectionState(false);
                clearGreenTimers();
                setLinePhase('error-loop');
                setError('connecting');
            });

            socket.on('status', (status) => setServerStatus(status));

            socket.on('daemon error', (message) => {
                console.warn('Got error message from daemon socket:', message);
            });

            socket.on('token expiring', () => updateToken(serverUuid, socket));
            socket.on('token expired', () => updateToken(serverUuid, socket));
            socket.on('jwt error', (jwtErr: string) => {
                setConnectionState(false);
                console.warn('JWT validation error from wings:', jwtErr);

                if (reconnectErrors.find((v) => jwtErr.toLowerCase().indexOf(v) >= 0)) {
                    updateToken(serverUuid, socket);
                } else {
                    clearGreenTimers();
                    setLinePhase('error-loop');
                    setError('Could not validate websocket credentials with the node.');
                }
            });

            socket.on('transfer status', (status: string) => {
                if (status === 'starting' || status === 'success') {
                    return;
                }

                socket.close();
                setError('connecting');
                clearGreenTimers();
                setLinePhase('error-loop');
                setConnectionState(false);
                setInstance(null);
                connect(serverUuid);
            });

            getWebsocketToken(serverUuid)
                .then((data) => {
                    socket.setToken(data.token).connect(data.socket);
                    setInstance(socket);
                })
                .catch((err) => {
                    console.error(err);
                    setConnectionState(false);
                    clearGreenTimers();
                    setLinePhase('error-loop');
                    setError('Node is unreachable — retrying connection automatically...');
                    retryTimerRef.current = window.setTimeout(() => {
                        connect(serverUuid);
                    }, 6000);
                });
        },
        [clearGreenTimers, clearRetryTimer, setConnectionState, setInstance, setServerStatus, triggerGreenSweep, updateToken]
    );

    const handleManualRetry = useCallback(() => {
        if (!uuid) return;
        clearRetryTimer();
        if (instance) {
            try {
                instance.close();
            } catch {
                // Ignore socket teardown errors.
            }
            setInstance(null);
        }
        setConnectionState(false);
        setError('connecting');
        clearGreenTimers();
        setLinePhase('error-loop');
        connect(uuid);
    }, [clearGreenTimers, clearRetryTimer, connect, instance, setConnectionState, setInstance, uuid]);

    useEffect(() => {
        if (connected) {
            setError('');
        }
    }, [connected]);

    // Mount / animate exit of the bottom-right status card cleanly
    useEffect(() => {
        if (cardExitTimerRef.current !== null) {
            window.clearTimeout(cardExitTimerRef.current);
            cardExitTimerRef.current = null;
        }

        if (error) {
            setDisplayedError(error);
            setCardClosing(false);
            setCardMounted(true);
            return undefined;
        }

        if (!cardMounted) return undefined;

        setCardClosing(true);
        cardExitTimerRef.current = window.setTimeout(() => {
            cardExitTimerRef.current = null;
            setCardMounted(false);
            setCardClosing(false);
            setDisplayedError('');
        }, 185);

        return () => {
            if (cardExitTimerRef.current !== null) {
                window.clearTimeout(cardExitTimerRef.current);
                cardExitTimerRef.current = null;
            }
        };
    }, [error, cardMounted]);

    useEffect(() => {
        return () => {
            instance && instance.close();
        };
    }, [instance]);

    useEffect(
        () => () => {
            clearRetryTimer();
            clearGreenTimers();
            if (cardExitTimerRef.current !== null) {
                window.clearTimeout(cardExitTimerRef.current);
            }
        },
        [clearGreenTimers, clearRetryTimer]
    );

    useEffect(() => {
        if (instance || !uuid) {
            return;
        }

        connect(uuid);
    }, [uuid, instance, connect]);

    if (typeof document === 'undefined') {
        return null;
    }

    const isReconnecting = displayedError === 'connecting';

    return createPortal(
        <>
            <TopSocketRail $phase={linePhase} aria-hidden={'true'}>
                {linePhase === 'error-loop' && <TopRedRunner />}
                {(linePhase === 'green-sweep' || linePhase === 'green-fade') && <TopGreenFill key={greenSeq} />}
            </TopSocketRail>

            {cardMounted && (
                <CornerDock>
                    <StatusCard role={'alert'} aria-live={'polite'} $closing={cardClosing}>
                        <IconBadge $reconnecting={isReconnecting} aria-hidden={'true'}>
                            {isReconnecting ? (
                                <LuminolIcon
                                    icon={Loader2}
                                    size={18}
                                    className={'spin-icon'}
                                    reducedMotion={'always'}
                                />
                            ) : (
                                <LuminolIcon icon={WifiOff} size={18} reducedMotion={'always'} />
                            )}
                        </IconBadge>
                        <TextStack>
                            <CardTitle>{isReconnecting ? 'Connecting to Node' : 'Node Unreachable'}</CardTitle>
                            <CardDesc>
                                {isReconnecting
                                    ? 'Having trouble reaching the server daemon, retrying...'
                                    : displayedError}
                            </CardDesc>
                        </TextStack>
                        {!isReconnecting && (
                            <RetryBtn type={'button'} data-luminol-ripple='false' onClick={handleManualRetry}>
                                <LuminolIcon icon={RefreshCw} size={12.5} reducedMotion={'always'} />
                                <span>Retry</span>
                            </RetryBtn>
                        )}
                    </StatusCard>
                </CornerDock>
            )}
        </>,
        document.body
    );
};
