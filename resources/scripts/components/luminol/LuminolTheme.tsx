import React, { useEffect, useMemo } from 'react';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { MorphIcon } from 'morphicons/react';
import type { IconInput } from './types';
import { css } from 'styled-components/macro';
import colors from '@/assets/luminol-colors.json';
import {
    LuminolPreferencesProvider,
    resolveUiFontStack,
    useLuminolPreferences,
} from '@/components/luminol/LuminolPreferences';

export const LUMINOL_THEME_NAME = 'Luminol';

/** Converts "#rrggbb" into "r, g, b" so palette colors can be used inside rgba(). */
export const hexToRgb = (hex: string): string => {
    const value = parseInt(hex.replace('#', ''), 16);

    return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

const primaryRgb = hexToRgb(colors.accent[500]);

// Use an opacity-only CSSMotion name so @rc-component/trigger always runs its prepare/align pass.
export const luminolDropdownProps = {
    transitionName: 'luminol-dropdown-motion',
    mouseEnterDelay: 0,
    mouseLeaveDelay: 0,
};

const luminolTheme: ThemeConfig = {
    algorithm: theme.darkAlgorithm,
    token: {
        colorPrimary: colors.accent[500],
        colorPrimaryHover: colors.accent[400],
        colorPrimaryActive: colors.accent[600],
        colorLink: colors.accent[500],
        colorLinkHover: colors.accent[300],
        colorLinkActive: colors.accent[600],
        colorInfo: colors.accent[500],
        colorSuccess: '#22c55e',
        colorWarning: '#f59e0b',
        colorError: '#f43f5e',
        colorBgBase: colors.background,
        colorBgContainer: colors.container,
        colorBgElevated: colors.elevated,
        colorBorder: colors.border,
        colorText: colors.text,
        colorTextSecondary: colors.textSecondary,
        colorTextTertiary: colors.textMuted,
        borderRadius: 8,
        borderRadiusSM: 6,
        borderRadiusLG: 10,
        controlHeight: 38,
        fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
        wireframe: false,
    },
    components: {
        Button: {
            borderRadius: 8,
            fontWeight: 500,
            // Typography table: button labels are 13px / 500 / 18px line-height.
            contentFontSize: 13,
            contentFontSizeLG: 13,
            contentFontSizeSM: 13,
            contentLineHeight: 18 / 13,
            contentLineHeightLG: 18 / 13,
            contentLineHeightSM: 18 / 13,
            primaryColor: colors.onPrimary,
            colorPrimary: colors.accent[500],
            colorPrimaryHover: colors.accent[400],
            colorPrimaryActive: colors.accent[600],
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
        },
        Card: {
            colorBgContainer: colors.container,
            colorBorderSecondary: colors.border,
        },
        Dropdown: {
            borderRadiusLG: 10,
            paddingBlock: 6,
            motionDurationMid: '0.1s',
        },
        Modal: {
            contentBg: colors.elevated,
            headerBg: 'transparent',
            footerBg: 'transparent',
            borderRadiusLG: 12,
        },
        Menu: {
            darkItemBg: 'transparent',
            darkItemSelectedBg: `rgba(${primaryRgb}, 0.18)`,
            darkItemHoverBg: 'rgba(255, 255, 255, 0.06)',
            itemBorderRadius: 6,
            motionDurationMid: '0.1s',
            motionDurationSlow: '0.15s',
        },
        Spin: {
            colorPrimary: colors.accent[500],
            dotSizeSM: 14,
            dotSize: 20,
            dotSizeLG: 28,
        },
        Progress: {
            defaultColor: colors.accent[500],
        },
    },
};

const isReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const createRipple = (target: HTMLElement, clientX: number, clientY: number) => {
    if (target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true' || isReducedMotion()) {
        return;
    }

    const rect = target.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
        return;
    }

    const computed = window.getComputedStyle(target);
    if (computed.overflow !== 'hidden') {
        target.style.overflow = 'hidden';
    }
    if (computed.position === 'static') {
        target.style.position = 'relative';
    }

    const size = Math.min(Math.max(rect.width, rect.height), 180);
    const ripple = document.createElement('span');

    ripple.className = 'luminol-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${clientX - rect.left - size / 2}px`;
    ripple.style.top = `${clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);

    // Closing a popup can cancel its children's animations. Always remove the ripple, even if
    // animationend never fires while the pre-mounted menu is hidden.
    const cleanupTimer = window.setTimeout(() => ripple.remove(), 500);
    const removeRipple = () => {
        window.clearTimeout(cleanupTimer);
        ripple.remove();
    };
    ripple.addEventListener('animationend', removeRipple, { once: true });
    ripple.addEventListener('animationcancel', removeRipple, { once: true });
};

const findRippleTarget = (node: EventTarget | null): HTMLElement | null => {
    if (!(node instanceof Element)) return null;

    if (
        node.closest(
            '[data-luminol-ripple="false"], .ant-dropdown, .ant-dropdown-trigger, .ant-select, .ant-select-dropdown, [aria-haspopup="menu"], [aria-haspopup="listbox"], [role="menu"], [role="listbox"], [role="menuitem"], [role="option"]'
        )
    ) {
        return null;
    }

    return node.closest<HTMLElement>(
        '[data-luminol-ripple="true"], .ant-btn:not([data-luminol-ripple="false"]), .ant-pagination-item, .ant-pagination-prev, .ant-pagination-next, .ant-tabs-tab'
    );
};

interface LuminolProviderProps {
    children?: React.ReactNode;
}

export const LuminolRippleProvider: React.FC<LuminolProviderProps> = ({ children }) => {
    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const target = findRippleTarget(event.target);
            if (target) createRipple(target, event.clientX, event.clientY);
        };

        document.addEventListener('pointerdown', onPointerDown, true);
        return () => document.removeEventListener('pointerdown', onPointerDown, true);
    }, []);

    return <>{children}</>;
};

export interface LuminolIconProps extends Omit<React.ComponentProps<typeof MorphIcon>, 'icon'> {
    icon: IconInput;
}

export const LuminolIcon = React.forwardRef<React.ElementRef<typeof MorphIcon>, LuminolIconProps>(
    ({ icon, size = 18, reducedMotion = 'user', ...props }, ref) => (
        <MorphIcon ref={ref} icon={icon} size={size} reducedMotion={reducedMotion} {...props} />
    )
);
LuminolIcon.displayName = 'LuminolIcon';

const backdropStyles = css`
    .luminol-shell {
        position: relative;
        min-height: 100vh;
        isolation: isolate;
        overflow: hidden;
        overflow: clip;
        background: var(--luminol-background);
    }

    .luminol-content {
        position: relative;
        z-index: 1;
        min-height: 100vh;
    }

    .luminol-ripple {
        position: absolute;
        z-index: 0;
        border-radius: 50%;
        pointer-events: none;
        background: rgba(var(--luminol-primary-rgb), 0.22);
        transform: scale(0);
        animation: luminol-ripple 420ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
    }

    [data-luminol-ripple='true'] > *:not(.luminol-ripple),
    .ant-btn > *:not(.luminol-ripple) {
        position: relative;
        z-index: 1;
    }

    @keyframes luminol-ripple {
        0% {
            transform: scale(0);
            opacity: 0.36;
        }
        100% {
            transform: scale(2.4);
            opacity: 0;
        }
    }
`;

const LuminolThemeInner: React.FC<LuminolProviderProps> = ({ children }) => {
    const { preferences, resolvedTheme, resolvedHighContrast } = useLuminolPreferences();

    const dynamicTheme = useMemo<ThemeConfig>(() => {
        const isLight = resolvedTheme === 'light';
        const isOled = resolvedTheme === 'oled';
        const uiFontStack = resolveUiFontStack(preferences.uiFont);
        const uiSize = preferences.uiFontSize;

        if (!isLight) {
            const bgBase = isOled ? '#000000' : resolvedHighContrast ? '#0c0c0c' : colors.background;
            const bgContainer = isOled
                ? resolvedHighContrast
                    ? '#070707'
                    : '#090909'
                : resolvedHighContrast
                ? '#161616'
                : colors.container;
            const bgElevated = isOled
                ? resolvedHighContrast
                    ? '#0c0c0c'
                    : '#0e0e0e'
                : resolvedHighContrast
                ? '#1c1c1c'
                : colors.elevated;
            const borderCol = isOled
                ? resolvedHighContrast
                    ? '#4d4d4d'
                    : '#242424'
                : resolvedHighContrast
                ? '#5c5c5c'
                : colors.border;

            return {
                ...luminolTheme,
                token: {
                    ...luminolTheme.token,
                    fontFamily: uiFontStack,
                    colorBgBase: bgBase,
                    colorBgContainer: bgContainer,
                    colorBgElevated: bgElevated,
                    colorBorder: borderCol,
                    colorText: resolvedHighContrast ? '#ffffff' : isOled ? '#f5f5f5' : colors.text,
                    colorTextSecondary: resolvedHighContrast ? '#dcdcdc' : isOled ? '#a8a8a8' : colors.textSecondary,
                    colorTextTertiary: resolvedHighContrast ? '#c2c2c2' : isOled ? '#787878' : colors.textMuted,
                },
                components: {
                    ...luminolTheme.components,
                    Button: {
                        ...luminolTheme.components?.Button,
                        contentFontSize: uiSize,
                        contentFontSizeLG: uiSize,
                        contentFontSizeSM: Math.max(12, uiSize - 1),
                    },
                    Card: {
                        colorBgContainer: bgContainer,
                        colorBorderSecondary: borderCol,
                    },
                    Modal: {
                        contentBg: bgElevated,
                        headerBg: 'transparent',
                        footerBg: 'transparent',
                        borderRadiusLG: 12,
                    },
                },
            };
        }

        return {
            algorithm: theme.defaultAlgorithm,
            token: {
                ...luminolTheme.token,
                fontFamily: uiFontStack,
                colorPrimary: colors.accent[600],
                colorPrimaryHover: colors.accent[500],
                colorPrimaryActive: colors.accent[700],
                colorLink: colors.accent[600],
                colorLinkHover: colors.accent[500],
                colorLinkActive: colors.accent[700],
                colorBgBase: resolvedHighContrast ? '#ffffff' : '#f5f5f7',
                colorBgContainer: '#ffffff',
                colorBgElevated: '#ffffff',
                colorBorder: resolvedHighContrast ? '#8e8e98' : '#dcdce2',
                colorText: resolvedHighContrast ? '#09090b' : '#171717',
                colorTextSecondary: resolvedHighContrast ? '#27272a' : '#52525b',
                colorTextTertiary: resolvedHighContrast ? '#3f3f46' : '#71717a',
            },
            components: {
                ...luminolTheme.components,
                Button: {
                    ...luminolTheme.components?.Button,
                    contentFontSize: uiSize,
                    contentFontSizeLG: uiSize,
                    contentFontSizeSM: Math.max(12, uiSize - 1),
                    primaryColor: '#ffffff',
                    colorPrimary: colors.accent[600],
                    colorPrimaryHover: colors.accent[500],
                    colorPrimaryActive: colors.accent[700],
                },
                Card: {
                    colorBgContainer: '#ffffff',
                    colorBorderSecondary: resolvedHighContrast ? '#8e8e98' : '#dcdce2',
                },
                Modal: {
                    contentBg: '#ffffff',
                    headerBg: 'transparent',
                    footerBg: 'transparent',
                    borderRadiusLG: 12,
                },
            },
        };
    }, [preferences.uiFont, preferences.uiFontSize, resolvedTheme, resolvedHighContrast]);

    return (
        <ConfigProvider theme={dynamicTheme} wave={{ disabled: true }}>
            <AntdApp>
                <LuminolRippleProvider>
                    <div
                        className='luminol-shell'
                        data-luminol-theme={LUMINOL_THEME_NAME}
                        data-luminol-mode={resolvedTheme}
                    >
                        <div className='luminol-content'>{children}</div>
                    </div>
                </LuminolRippleProvider>
            </AntdApp>
        </ConfigProvider>
    );
};

export const LuminolThemeProvider: React.FC<LuminolProviderProps> = ({ children }) => (
    <LuminolPreferencesProvider>
        <LuminolThemeInner>{children}</LuminolThemeInner>
    </LuminolPreferencesProvider>
);

export { backdropStyles };
