import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import Reaptcha from 'reaptcha';
import styled from 'styled-components/macro';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';
import { CaptchaProvider } from '@/state/settings';

export interface CaptchaWidgetHandle {
    execute: () => Promise<void>;
    reset: () => void;
}

export interface CaptchaWidgetProps {
    provider?: CaptchaProvider;
    siteKey: string;
    onVerify: (token: string) => void;
    onExpire?: () => void;
    onError?: (message?: string) => void;
}

declare global {
    interface Window {
        hcaptcha?: {
            render: (container: HTMLElement, params: Record<string, unknown>) => string;
            execute: (widgetId?: string) => void;
            reset: (widgetId?: string) => void;
            remove: (widgetId?: string) => void;
        };
        turnstile?: {
            render: (container: HTMLElement, params: Record<string, unknown>) => string;
            execute: (containerOrId?: HTMLElement | string) => void;
            reset: (widgetId?: string) => void;
            remove: (widgetId?: string) => void;
        };
        __luminolOnHCaptchaLoad?: () => void;
        __luminolOnTurnstileLoad?: () => void;
    }
}

let hcaptchaScriptPromise: Promise<void> | null = null;
let turnstileScriptPromise: Promise<void> | null = null;

const loadHCaptchaScript = (): Promise<void> => {
    if (typeof window === 'undefined') return Promise.resolve();
    if (window.hcaptcha && typeof window.hcaptcha.render === 'function') {
        return Promise.resolve();
    }
    if (hcaptchaScriptPromise) return hcaptchaScriptPromise;

    hcaptchaScriptPromise = new Promise<void>((resolve, reject) => {
        window.__luminolOnHCaptchaLoad = () => resolve();
        const script = document.createElement('script');
        script.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=__luminolOnHCaptchaLoad';
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            hcaptchaScriptPromise = null;
            reject(new Error('Unable to load hCaptcha verification script.'));
        };
        document.head.appendChild(script);
    });

    return hcaptchaScriptPromise;
};

const loadTurnstileScript = (): Promise<void> => {
    if (typeof window === 'undefined') return Promise.resolve();
    if (window.turnstile && typeof window.turnstile.render === 'function') {
        return Promise.resolve();
    }
    if (turnstileScriptPromise) return turnstileScriptPromise;

    turnstileScriptPromise = new Promise<void>((resolve, reject) => {
        window.__luminolOnTurnstileLoad = () => resolve();
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__luminolOnTurnstileLoad';
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            turnstileScriptPromise = null;
            reject(new Error('Unable to load Cloudflare Turnstile verification script.'));
        };
        document.head.appendChild(script);
    });

    return turnstileScriptPromise;
};

const TurnstileSlot = styled.div`
    width: 100%;
    min-height: 0;
    display: flex;
    justify-content: center;
    overflow: hidden;

    &:empty {
        display: none;
    }
`;

const HiddenSlot = styled.div`
    height: 0;
`;

const CaptchaWidget = forwardRef<CaptchaWidgetHandle, CaptchaWidgetProps>(
    ({ provider = 'recaptcha', siteKey, onVerify, onExpire, onError }, ref) => {
        const { resolvedTheme } = useLuminolPreferences();
        const widgetTheme = resolvedTheme === 'light' ? 'light' : 'dark';

        const reaptchaRef = useRef<Reaptcha>(null);
        const containerRef = useRef<HTMLDivElement>(null);
        const widgetIdRef = useRef<string | null>(null);

        const callbacksRef = useRef({ onVerify, onExpire, onError });
        callbacksRef.current = { onVerify, onExpire, onError };

        useEffect(() => {
            if (provider === 'recaptcha') return undefined;

            let cancelled = false;
            const target = containerRef.current;
            if (!target || !siteKey) return undefined;

            if (provider === 'hcaptcha') {
                loadHCaptchaScript()
                    .then(() => {
                        if (cancelled || !containerRef.current || !window.hcaptcha) return;
                        containerRef.current.innerHTML = '';
                        widgetIdRef.current = window.hcaptcha.render(containerRef.current, {
                            sitekey: siteKey,
                            size: 'invisible',
                            theme: widgetTheme,
                            callback: (token: string) => callbacksRef.current.onVerify(token),
                            'expired-callback': () => callbacksRef.current.onExpire?.(),
                            'chalexpired-callback': () => callbacksRef.current.onExpire?.(),
                            'close-callback': () => callbacksRef.current.onExpire?.(),
                            'error-callback': () =>
                                callbacksRef.current.onError?.('hCaptcha verification encountered an error.'),
                        });
                    })
                    .catch((err: Error) => {
                        if (!cancelled) callbacksRef.current.onError?.(err.message);
                    });

                return () => {
                    cancelled = true;
                    if (widgetIdRef.current !== null && window.hcaptcha) {
                        try {
                            window.hcaptcha.remove(widgetIdRef.current);
                        } catch {
                            // Ignore teardown errors if iframe was already detached.
                        }
                    }
                    widgetIdRef.current = null;
                };
            }

            if (provider === 'turnstile') {
                loadTurnstileScript()
                    .then(() => {
                        if (cancelled || !containerRef.current || !window.turnstile) return;
                        containerRef.current.innerHTML = '';
                        widgetIdRef.current = window.turnstile.render(containerRef.current, {
                            sitekey: siteKey,
                            theme: widgetTheme,
                            size: 'flexible',
                            callback: (token: string) => callbacksRef.current.onVerify(token),
                            'expired-callback': () => callbacksRef.current.onExpire?.(),
                            'timeout-callback': () => callbacksRef.current.onExpire?.(),
                            'error-callback': () => {
                                callbacksRef.current.onError?.(
                                    'Cloudflare Turnstile verification failed. Please check your Site Key configuration.'
                                );
                                return true;
                            },
                        });
                    })
                    .catch((err: Error) => {
                        if (!cancelled) callbacksRef.current.onError?.(err.message);
                    });

                return () => {
                    cancelled = true;
                    if (widgetIdRef.current !== null && window.turnstile) {
                        try {
                            window.turnstile.remove(widgetIdRef.current);
                        } catch {
                            // Ignore teardown errors.
                        }
                    }
                    widgetIdRef.current = null;
                };
            }

            return undefined;
        }, [provider, siteKey, widgetTheme]);

        useImperativeHandle(
            ref,
            () => ({
                execute: async () => {
                    if (provider === 'recaptcha') {
                        if (!reaptchaRef.current) {
                            throw new Error('reCAPTCHA widget is not ready yet. Please try again.');
                        }
                        await reaptchaRef.current.execute();
                        return;
                    }

                    if (provider === 'hcaptcha') {
                        await loadHCaptchaScript();
                        if (!window.hcaptcha || widgetIdRef.current === null) {
                            throw new Error('hCaptcha widget is still loading. Please try again.');
                        }
                        window.hcaptcha.execute(widgetIdRef.current);
                        return;
                    }

                    if (provider === 'turnstile') {
                        await loadTurnstileScript();
                        if (!window.turnstile || widgetIdRef.current === null) {
                            throw new Error('Cloudflare Turnstile is still loading. Please try again.');
                        }
                    }
                },
                reset: () => {
                    if (provider === 'recaptcha') {
                        reaptchaRef.current?.reset();
                        return;
                    }
                    if (provider === 'hcaptcha' && widgetIdRef.current !== null && window.hcaptcha) {
                        try {
                            window.hcaptcha.reset(widgetIdRef.current);
                        } catch {
                            // Ignore reset errors.
                        }
                        return;
                    }
                    if (provider === 'turnstile' && widgetIdRef.current !== null && window.turnstile) {
                        try {
                            window.turnstile.reset(widgetIdRef.current);
                        } catch {
                            // Ignore reset errors.
                        }
                    }
                },
            }),
            [provider]
        );

        if (provider === 'recaptcha') {
            return (
                <Reaptcha
                    ref={reaptchaRef}
                    size={'invisible'}
                    sitekey={siteKey || '_invalid_key'}
                    onVerify={onVerify}
                    onExpire={onExpire}
                    onError={() => onError?.('Google reCAPTCHA encountered an error.')}
                />
            );
        }

        if (provider === 'turnstile') {
            return <TurnstileSlot ref={containerRef} />;
        }

        return <HiddenSlot ref={containerRef} />;
    }
);

CaptchaWidget.displayName = 'CaptchaWidget';

export default CaptchaWidget;
