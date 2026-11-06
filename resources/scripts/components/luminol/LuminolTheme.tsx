import React, { useEffect } from 'react';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { MorphIcon } from 'morphicons/react';
import type { IconInput } from './types';
import { css } from 'styled-components/macro';
import colors from '@/assets/luminol-colors.json';

export const LUMINOL_THEME_NAME = 'Luminol';

/** Converts "#rrggbb" into "r, g, b" so palette colors can be used inside rgba(). */
export const hexToRgb = (hex: string): string => {
    const value = parseInt(hex.replace('#', ''), 16);

    return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

const primaryRgb = hexToRgb(colors.accent[500]);

// Avoid the hidden preparation frames before Ant Design's default popup animation.
export const luminolDropdownProps = {
    transitionName: '',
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
        borderRadius: 14,
        borderRadiusSM: 10,
        borderRadiusLG: 18,
        controlHeight: 42,
        fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
        wireframe: false,
    },
    components: {
        Button: {
            borderRadius: 12,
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
            primaryShadow: `0 4px 18px rgba(${primaryRgb}, 0.28)`,
        },
        Card: {
            colorBgContainer: colors.container,
            colorBorderSecondary: colors.border,
        },
        Dropdown: {
            borderRadiusLG: 14,
            paddingBlock: 6,
            motionDurationMid: '0.1s',
        },
        Modal: {
            contentBg: colors.elevated,
            headerBg: 'transparent',
            footerBg: 'transparent',
            borderRadiusLG: 18,
        },
        Menu: {
            darkItemBg: 'transparent',
            darkItemSelectedBg: `rgba(${primaryRgb}, 0.18)`,
            darkItemHoverBg: 'rgba(255, 255, 255, 0.06)',
            itemBorderRadius: 10,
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
    const size = Math.max(rect.width, rect.height) * 1.25;
    const ripple = document.createElement('span');

    ripple.className = 'luminol-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${clientX - rect.left - size / 2}px`;
    ripple.style.top = `${clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
};

const findRippleTarget = (node: EventTarget | null): HTMLElement | null => {
    if (!(node instanceof Element)) return null;

    return node.closest<HTMLElement>(
        '[data-luminol-ripple], button:not([data-luminol-ripple="false"]), [role="button"], .ant-dropdown-menu-item, .ant-menu-item, .ant-menu-submenu-title, .ant-pagination-item, .ant-pagination-prev, .ant-pagination-next, .ant-tabs-tab, .ant-modal-close'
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
        background: rgba(var(--luminol-primary-rgb), 0.32);
        transform: scale(0);
        animation: luminol-ripple 550ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
    }

    button > *:not(.luminol-ripple),
    [role='button'] > *:not(.luminol-ripple),
    .ant-btn > *:not(.luminol-ripple),
    .ant-dropdown-menu-item > *:not(.luminol-ripple),
    .ant-menu-item > *:not(.luminol-ripple),
    .ant-menu-submenu-title > *:not(.luminol-ripple) {
        position: relative;
        z-index: 1;
    }

    @keyframes luminol-ripple {
        0% {
            transform: scale(0);
            opacity: 0.58;
        }
        100% {
            transform: scale(4.8);
            opacity: 0;
        }
    }
`;

export const LuminolThemeProvider: React.FC<LuminolProviderProps> = ({ children }) => (
    <ConfigProvider theme={luminolTheme} wave={{ disabled: true }}>
        <AntdApp>
            <LuminolRippleProvider>
                <div className='luminol-shell' data-luminol-theme={LUMINOL_THEME_NAME}>
                    <div className='luminol-content'>{children}</div>
                </div>
            </LuminolRippleProvider>
        </AntdApp>
    </ConfigProvider>
);

export { backdropStyles };
