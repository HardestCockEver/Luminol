import { createGlobalStyle } from 'styled-components/macro';
import { backdropStyles, hexToRgb } from '@/components/luminol/LuminolTheme';
import colors from '@/assets/luminol-colors.json';
// Inter Variable (weight axis) with latin, latin-ext and vietnamese subsets, loaded per unicode-range.
import '@fontsource-variable/inter/wght.css';

const fontStack = "var(--luminol-ui-font, 'Geist Variable', Geist, 'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif)";

export default createGlobalStyle`
    :root {
        --luminol-ui-font: 'Geist Variable', Geist, 'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif;
        --luminol-ui-font-size: 13px;
        --luminol-code-font: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
        --luminol-code-font-size: 13px;
        --luminol-chat-max-width: 620px;
        --luminol-primary: ${colors.accent[500]};
        --luminol-primary-hover: ${colors.accent[400]};
        --luminol-primary-active: ${colors.accent[600]};
        --luminol-primary-light: ${colors.accent[300]};
        --luminol-primary-rgb: ${hexToRgb(colors.accent[500])};
        --luminol-on-primary: ${colors.onPrimary};
        --luminol-background: ${colors.background};
        --luminol-background-rgb: ${hexToRgb(colors.background)};
        --luminol-surface: ${colors.container};
        --luminol-sidebar-bg: #171717;
        --luminol-elevated: ${colors.elevated};
        --luminol-control: ${colors.control};
        --luminol-hover: ${colors.hover};
        --luminol-border: ${colors.border};
        --luminol-border-subtle: #2a2a2a;
        --luminol-text: ${colors.text};
        --luminol-text-secondary: ${colors.textSecondary};
        --luminol-text-muted: ${colors.textMuted};
        --luminol-danger-text: #fca5a5;
        --luminol-danger-bg: rgba(244, 63, 94, 0.14);
        --luminol-danger-border: rgba(244, 63, 94, 0.34);
        --luminol-gray-50: 240, 240, 240;
        --luminol-gray-100: 229, 229, 229;
        --luminol-gray-200: 212, 212, 212;
        --luminol-gray-300: 176, 176, 176;
        --luminol-gray-400: 153, 153, 153;
        --luminol-gray-500: 115, 115, 115;
        --luminol-gray-600: 64, 64, 64;
        --luminol-gray-700: 40, 40, 40;
        --luminol-gray-800: 32, 32, 32;
        --luminol-gray-900: 28, 28, 28;
        --luminol-gray-950: 20, 20, 20;
        --luminol-glass-bg: rgba(32, 32, 32, 0.48);
        --luminol-glass-sidebar-bg: rgba(23, 23, 23, 0.52);
        --luminol-glass-hover: rgba(255, 255, 255, 0.07);
        --luminol-glass-active: rgba(255, 255, 255, 0.115);
        --luminol-glass-divider: rgba(255, 255, 255, 0.08);
        --luminol-glass-shadow: 0 24px 54px rgba(0, 0, 0, 0.46), 0 4px 14px rgba(0, 0, 0, 0.28);
        --luminol-glass-sidebar-shadow: 16px 0 44px rgba(0, 0, 0, 0.28);
        --luminol-glass-filter: blur(14px) saturate(180%) brightness(1.06);
        color-scheme: dark;
    }

    html[data-luminol-contrast='high']:not([data-luminol-mode='light']):not([data-luminol-mode='oled']) {
        --luminol-background: #0c0c0c;
        --luminol-background-rgb: 12, 12, 12;
        --luminol-surface: #161616;
        --luminol-sidebar-bg: #121212;
        --luminol-elevated: #1c1c1c;
        --luminol-control: #161616;
        --luminol-hover: #2c2c2c;
        --luminol-border: #5c5c5c;
        --luminol-border-subtle: #4a4a4a;
        --luminol-text: #ffffff;
        --luminol-text-secondary: #dcdcdc;
        --luminol-text-muted: #c2c2c2;
        --luminol-gray-50: 255, 255, 255;
        --luminol-gray-100: 245, 245, 245;
        --luminol-gray-200: 228, 228, 228;
        --luminol-gray-300: 212, 212, 212;
        --luminol-gray-400: 194, 194, 194;
        --luminol-gray-600: 92, 92, 92;
    }

    html[data-luminol-mode='oled'] {
        --luminol-background: #000000;
        --luminol-background-rgb: 0, 0, 0;
        --luminol-surface: #090909;
        --luminol-sidebar-bg: #000000;
        --luminol-elevated: #0e0e0e;
        --luminol-control: #050505;
        --luminol-hover: #161616;
        --luminol-border: #242424;
        --luminol-border-subtle: #181818;
        --luminol-text: #f5f5f5;
        --luminol-text-secondary: #a8a8a8;
        --luminol-text-muted: #787878;
        --luminol-gray-50: 245, 245, 245;
        --luminol-gray-100: 232, 232, 232;
        --luminol-gray-200: 212, 212, 212;
        --luminol-gray-300: 176, 176, 176;
        --luminol-gray-400: 150, 150, 150;
        --luminol-gray-500: 112, 112, 112;
        --luminol-gray-600: 46, 46, 46;
        --luminol-gray-700: 24, 24, 24;
        --luminol-gray-800: 14, 14, 14;
        --luminol-gray-900: 9, 9, 9;
        --luminol-gray-950: 0, 0, 0;
        --luminol-glass-bg: rgba(22, 22, 22, 0.5);
        --luminol-glass-sidebar-bg: rgba(18, 18, 18, 0.5);
        --luminol-glass-hover: rgba(255, 255, 255, 0.075);
        --luminol-glass-active: rgba(255, 255, 255, 0.12);
        --luminol-glass-divider: rgba(255, 255, 255, 0.08);
        --luminol-glass-shadow: 0 24px 56px rgba(0, 0, 0, 0.84), 0 4px 14px rgba(0, 0, 0, 0.58);
        --luminol-glass-sidebar-shadow: 16px 0 48px rgba(0, 0, 0, 0.68);
        --luminol-glass-filter: blur(14px) saturate(185%) brightness(1.12);
        color-scheme: dark;
    }

    html[data-luminol-mode='oled'][data-luminol-contrast='high'] {
        --luminol-background: #000000;
        --luminol-background-rgb: 0, 0, 0;
        --luminol-surface: #070707;
        --luminol-sidebar-bg: #000000;
        --luminol-elevated: #0c0c0c;
        --luminol-control: #040404;
        --luminol-hover: #1f1f1f;
        --luminol-border: #4d4d4d;
        --luminol-border-subtle: #383838;
        --luminol-text: #ffffff;
        --luminol-text-secondary: #e2e2e2;
        --luminol-text-muted: #c4c4c4;
        --luminol-gray-50: 255, 255, 255;
        --luminol-gray-100: 245, 245, 245;
        --luminol-gray-200: 228, 228, 228;
        --luminol-gray-300: 212, 212, 212;
        --luminol-gray-400: 194, 194, 194;
        --luminol-gray-600: 77, 77, 77;
    }

    html[data-luminol-mode='light'] {
        --luminol-primary: ${colors.accent[600]};
        --luminol-primary-hover: ${colors.accent[500]};
        --luminol-primary-active: ${colors.accent[700]};
        --luminol-primary-light: ${colors.accent[600]};
        --luminol-primary-rgb: ${hexToRgb(colors.accent[600])};
        --luminol-on-primary: #ffffff;
        --luminol-background: #f5f5f7;
        --luminol-background-rgb: 245, 245, 247;
        --luminol-surface: #ffffff;
        --luminol-sidebar-bg: #fafafa;
        --luminol-elevated: #ffffff;
        --luminol-control: #ffffff;
        --luminol-hover: #efeff3;
        --luminol-border: #dcdce2;
        --luminol-border-subtle: #e4e4ea;
        --luminol-text: #171717;
        --luminol-text-secondary: #52525b;
        --luminol-text-muted: #71717a;
        --luminol-danger-text: #dc2626;
        --luminol-danger-bg: rgba(239, 68, 68, 0.1);
        --luminol-danger-border: rgba(239, 68, 68, 0.35);
        --luminol-gray-50: 23, 23, 23;
        --luminol-gray-100: 24, 24, 27;
        --luminol-gray-200: 39, 39, 42;
        --luminol-gray-300: 82, 82, 91;
        --luminol-gray-400: 113, 113, 122;
        --luminol-gray-500: 138, 138, 148;
        --luminol-gray-600: 212, 212, 220;
        --luminol-gray-700: 240, 240, 244;
        --luminol-gray-800: 244, 244, 248;
        --luminol-gray-900: 236, 236, 242;
        --luminol-gray-950: 245, 245, 247;
        --luminol-glass-bg: rgba(255, 255, 255, 0.56);
        --luminol-glass-sidebar-bg: rgba(250, 250, 252, 0.58);
        --luminol-glass-hover: rgba(15, 23, 42, 0.06);
        --luminol-glass-active: rgba(15, 23, 42, 0.1);
        --luminol-glass-divider: rgba(15, 23, 42, 0.08);
        --luminol-glass-shadow: 0 20px 48px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05);
        --luminol-glass-sidebar-shadow: 14px 0 38px rgba(15, 23, 42, 0.07);
        --luminol-glass-filter: blur(14px) saturate(180%) brightness(1.02);
        color-scheme: light;
    }

    html[data-luminol-mode='light'][data-luminol-contrast='high'] {
        --luminol-background: #ffffff;
        --luminol-background-rgb: 255, 255, 255;
        --luminol-surface: #ffffff;
        --luminol-sidebar-bg: #f4f4f5;
        --luminol-elevated: #ffffff;
        --luminol-control: #ffffff;
        --luminol-hover: #e4e4e7;
        --luminol-border: #8e8e98;
        --luminol-border-subtle: #9e9ea8;
        --luminol-text: #09090b;
        --luminol-text-secondary: #27272a;
        --luminol-text-muted: #3f3f46;
        --luminol-gray-50: 9, 9, 11;
        --luminol-gray-100: 9, 9, 11;
        --luminol-gray-200: 24, 24, 27;
        --luminol-gray-300: 39, 39, 42;
        --luminol-gray-400: 63, 63, 70;
        --luminol-gray-600: 142, 142, 152;
    }

    body,
    body[class] {
        margin: 0;
        min-width: 320px;
        background: var(--luminol-background);
        color: var(--luminol-text);
        font-family: ${fontStack};
        font-size: calc(var(--luminol-ui-font-size, 13px) + 2px);
        font-weight: 400;
        line-height: 1.5;
        letter-spacing: normal;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
    }

    code,
    pre,
    kbd,
    samp {
        font-family: var(--luminol-code-font);
    }

    html {
        scrollbar-gutter: stable;
        font-family: ${fontStack};
    }

    html, body, #app {
        min-height: 100%;
    }

    h1, h2, h3, h4, h5, h6 {
        font-weight: 500;
        letter-spacing: normal;
    }

    p {
        color: var(--luminol-text-secondary);
        line-height: 1.375;
        font-family: ${fontStack};
    }

    form {
        margin: 0;
    }

    textarea, select, input, button, label, .ant-input, .ant-select, .ant-btn, .ant-typography, .luminol-modal, .luminol-dialog {
        font-family: ${fontStack};
    }

    textarea, select, input, button, button:focus, button:focus-visible {
        outline: none;
    }

    .input-help {
        margin: 6px 0 0;
        font-family: ${fontStack};
        font-size: 12px;
        line-height: 17px;
        color: var(--luminol-text-muted);
    }

    .input-help.error {
        color: var(--luminol-danger-text);
    }

    a,
    button,
    [role='button'],
    [role='menuitem'],
    [role='option'],
    .ant-btn {
        -webkit-tap-highlight-color: transparent;
    }

    input[type=number]::-webkit-outer-spin-button,
    input[type=number]::-webkit-inner-spin-button {
        -webkit-appearance: none !important;
        margin: 0;
    }

    input[type=number] {
        -moz-appearance: textfield !important;
    }

    /* Scroll Bar Style */
    ::-webkit-scrollbar {
        background: none;
        width: 16px;
        height: 16px;
    }

    ::-webkit-scrollbar-thumb {
        border: solid 0 rgb(0 0 0 / 0%);
        border-right-width: 4px;
        border-left-width: 4px;
        -webkit-border-radius: 9px 4px;
        -webkit-box-shadow: inset 0 0 0 1px #737373, inset 0 0 0 4px #404040;
    }

    ::-webkit-scrollbar-track-piece {
        margin: 4px 0;
    }

    ::-webkit-scrollbar-thumb:horizontal {
        border-right-width: 0;
        border-left-width: 0;
        border-top-width: 4px;
        border-bottom-width: 4px;
        -webkit-border-radius: 4px 9px;
    }

    ::-webkit-scrollbar-corner {
        background: transparent;
    }

    ${backdropStyles}

    .ant-app {
        min-height: 100vh;
        background: transparent;
    }

    .ant-btn {
        position: relative;
        overflow: hidden;
        letter-spacing: normal;
        transition: transform 150ms ease, box-shadow 150ms ease, background 150ms ease;
    }

    [data-luminol-ripple='true'] {
        position: relative;
        overflow: hidden;
    }

    .ant-btn:not(:disabled):active {
        transform: scale(0.98);
    }

    .ant-btn,
    .ant-btn-primary {
        box-shadow: none !important;
    }

    .ant-btn.luminol-text-button,
    .luminol-modal .ant-btn-default,
    .luminol-dialog .ant-btn-default {
        border: 1px solid var(--luminol-border-subtle) !important;
        background: var(--luminol-hover) !important;
        color: var(--luminol-text-secondary) !important;
    }

    .ant-btn.luminol-text-button:hover:not(:disabled),
    .luminol-modal .ant-btn-default:hover:not(:disabled),
    .luminol-dialog .ant-btn-default:hover:not(:disabled) {
        border: 1px solid var(--luminol-border) !important;
        background: var(--luminol-border-subtle) !important;
        color: var(--luminol-text) !important;
    }

    .ant-card,
    .ant-dropdown,
    .ant-popover .ant-popover-inner {
        border: 1px solid var(--luminol-border);
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32);
        backdrop-filter: blur(18px);
    }

    .ant-modal .ant-modal-container {
        padding: 20px;
        background: var(--luminol-elevated) !important;
        border: 1px solid var(--luminol-border-subtle);
        border-radius: 12px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
    }

    .ant-modal .ant-modal-content {
        background: transparent;
        border: 0;
        box-shadow: none;
    }

    .ant-dropdown,
    .ant-select-dropdown {
        max-width: calc(100vw - 16px);
        box-sizing: border-box;
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
    }

    .ant-dropdown ::-webkit-scrollbar,
    .ant-select-dropdown ::-webkit-scrollbar {
        width: 4px;
        height: 4px;
    }

    .ant-dropdown ::-webkit-scrollbar-thumb,
    .ant-select-dropdown ::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.2);
        -webkit-box-shadow: none;
        box-shadow: none;
    }

    .ant-dropdown {
        overflow: hidden;
        padding: 6px;
        background: var(--luminol-elevated);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
    }

    /*
     * Dropdown open/close motion via CSSMotion lifecycle:
     * - Keep BOTH -prepare AND intermediate STEP_START (:not(*-active)) at opacity: 0 so CSSMotion
     *   never flashes opacity: 1 between STEP_PREPARE and STEP_ACTIVE.
     * - Avoid scale() on .ant-dropdown so @rc-component/trigger ResizeObserver never shifts left sideways.
     */
    .ant-dropdown.luminol-dropdown-motion-appear:not(.luminol-dropdown-motion-appear-active),
    .ant-dropdown.luminol-dropdown-motion-enter:not(.luminol-dropdown-motion-enter-active),
    .ant-select-dropdown.luminol-dropdown-motion-appear:not(.luminol-dropdown-motion-appear-active),
    .ant-select-dropdown.luminol-dropdown-motion-enter:not(.luminol-dropdown-motion-enter-active),
    .ant-dropdown.luminol-account-motion-appear:not(.luminol-account-motion-appear-active),
    .ant-dropdown.luminol-account-motion-enter:not(.luminol-account-motion-enter-active),
    .ant-dropdown.luminol-dropdown-motion-appear-prepare,
    .ant-dropdown.luminol-dropdown-motion-enter-prepare,
    .ant-select-dropdown.luminol-dropdown-motion-appear-prepare,
    .ant-select-dropdown.luminol-dropdown-motion-enter-prepare,
    .ant-dropdown.luminol-account-motion-appear-prepare,
    .ant-dropdown.luminol-account-motion-enter-prepare {
        opacity: 0 !important;
        transform: none !important;
        animation: none !important;
    }

    .ant-dropdown.luminol-dropdown-motion-appear-active,
    .ant-dropdown.luminol-dropdown-motion-enter-active,
    .ant-select-dropdown.luminol-dropdown-motion-appear-active,
    .ant-select-dropdown.luminol-dropdown-motion-enter-active {
        transform-origin: top right;
        animation: luminol-dropdown-in 175ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .ant-dropdown.luminol-dropdown-motion-leave,
    .ant-select-dropdown.luminol-dropdown-motion-leave {
        transform-origin: top right;
        pointer-events: none;
        animation: luminol-dropdown-out 135ms cubic-bezier(0.4, 0, 0.2, 1) both;
    }

    @keyframes luminol-item-in {
        from {
            opacity: 0;
            transform: translateY(-3px);
        }
        to {
            opacity: 1;
            transform: none;
        }
    }

    .ant-dropdown.luminol-account-dropdown {
        animation: none;
        transition: none;
    }

    .ant-dropdown.luminol-account-motion-appear-active,
    .ant-dropdown.luminol-account-motion-enter-active {
        transform-origin: top right;
        animation: luminol-dropdown-in 175ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }

    .ant-dropdown.luminol-account-motion-leave {
        transform-origin: top right;
        pointer-events: none;
        animation: luminol-dropdown-out 135ms cubic-bezier(0.4, 0, 0.2, 1) both;
    }

    @keyframes luminol-dropdown-in {
        from {
            opacity: 0;
            transform: translate3d(0, -5px, 0);
        }
        to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
        }
    }

    @keyframes luminol-dropdown-out {
        from {
            opacity: 1;
            transform: translate3d(0, 0, 0);
        }
        to {
            opacity: 0;
            transform: translate3d(0, -4px, 0);
        }
    }

    .ant-dropdown.luminol-account-dropdown {
        padding: 0;
        background: var(--luminol-elevated);
        border: 1px solid var(--luminol-border);
        border-radius: 12px;
        box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45);
    }

    .luminol-language-flag {
        font-size: 1rem;
        line-height: 1;
    }

    .luminol-language-option {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        min-width: 6rem;
    }

    .ant-dropdown.luminol-language-dropdown {
        padding: 6px;
        background: var(--luminol-elevated) !important;
        border: 1px solid var(--luminol-border);
        border-radius: 10px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42);
    }

    .luminol-language-dropdown .ant-dropdown-menu {
        background: transparent !important;
    }

    .luminol-language-dropdown .ant-dropdown-menu-item {
        color: var(--luminol-text);
        border-radius: 6px;
    }

    .luminol-language-dropdown .ant-dropdown-menu-item:hover {
        background: var(--luminol-hover) !important;
    }

    .ant-dropdown.luminol-context-dropdown {
        padding: 0 !important;
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        overflow: visible;
    }

    .luminol-context-menu {
        min-width: 10.5rem;
        padding: 4px;
        overflow: hidden;
        background: var(--luminol-elevated);
        border: 1px solid var(--luminol-border);
        border-radius: 8px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }

    .ant-dropdown-menu {
        background: transparent !important;
    }

    html[data-luminol-glass='on'] .ant-message-notice-content,
    html[data-luminol-glass='on'] .ant-notification-notice {
        background: var(--luminol-glass-bg) !important;
        border: 0 !important;
        border-radius: 13px !important;
        box-shadow: var(--luminol-glass-shadow) !important;
        -webkit-backdrop-filter: var(--luminol-glass-filter) !important;
        backdrop-filter: var(--luminol-glass-filter) !important;
    }

    .ant-dropdown-menu-item,
    .ant-menu-item,
    .ant-menu-submenu-title,
    .ant-pagination-item,
    .ant-pagination-prev,
    .ant-pagination-next,
    .ant-tabs-tab,
    .ant-modal-close {
        position: relative;
        overflow: hidden;
    }

    .ant-input,
    .ant-input-affix-wrapper,
    .ant-select-selector,
    .ant-picker,
    .ant-input-number {
        background: var(--luminol-control) !important;
        border-color: var(--luminol-border) !important;
    }

    .ant-input:hover,
    .ant-input-affix-wrapper:hover,
    .ant-select:not(.ant-select-disabled):hover .ant-select-selector {
        border-color: rgba(var(--luminol-primary-rgb), 0.7) !important;
    }

    .ant-input:focus,
    .ant-input-affix-wrapper-focused,
    .ant-select-focused .ant-select-selector {
        border-color: var(--luminol-primary) !important;
        box-shadow: 0 0 0 3px rgba(var(--luminol-primary-rgb), 0.16) !important;
    }

    /* Inset paint covers the browser's forced autofill background without delaying color changes.
     * Keep hover/focus specificity above scoped auth styles, including their !important shadows. */
    input.ant-input:is(:autofill, :-webkit-autofill),
    input.ant-input:is(:autofill, :-webkit-autofill):hover,
    input.ant-input:is(:autofill, :-webkit-autofill):focus {
        background: var(--luminol-control) !important;
        color: var(--luminol-text) !important;
        -webkit-text-fill-color: var(--luminol-text) !important;
        caret-color: var(--luminol-text) !important;
        box-shadow: inset 0 0 0 1000px var(--luminol-control),
            var(--luminol-autofill-focus-shadow, 0 0 0 0 transparent) !important;
        transition-property: border-color !important;
    }

    input.ant-input:is(:autofill, :-webkit-autofill):focus {
        --luminol-autofill-focus-shadow: var(--ant-input-active-shadow,
            0 0 0 3px rgba(var(--luminol-primary-rgb), 0.16));
    }

    input.ant-input.ant-input-status-error:is(:autofill, :-webkit-autofill):focus {
        --luminol-autofill-focus-shadow: var(--ant-input-error-active-shadow, 0 0 0 3px rgba(244, 63, 94, 0.16));
    }

    input.ant-input.ant-input-status-warning:is(:autofill, :-webkit-autofill):focus {
        --luminol-autofill-focus-shadow: var(--ant-input-warning-active-shadow, 0 0 0 3px rgba(245, 158, 11, 0.16));
    }

    /* Password focus/error decoration belongs to the affix wrapper, never its inner input.
     * Paint the inner control before autofill too, avoiding a white flash or nested rounded box. */
    .ant-input-affix-wrapper.ant-input-password > input.ant-input {
        --luminol-autofill-focus-shadow: 0 0 0 0 transparent !important;
        background: var(--luminol-control) !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: inset 0 0 0 1000px var(--luminol-control) !important;
        transition-property: border-color !important;
    }

    .ant-modal-mask {
        background: rgba(0, 0, 0, 0.78);
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
    }

    .ant-modal .ant-modal-header {
        margin-bottom: 14px;
        background: transparent;
    }

    .ant-modal .ant-modal-footer {
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid var(--luminol-border-subtle);
        background: transparent;
    }

    .luminol-dialog-footer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 6px;
        padding: 0;
        background: transparent;
    }

    .luminol-dialog-footer > * {
        margin: 0 !important;
    }

    .luminol-modal__body {
        position: relative;
        min-height: 2rem;
    }

    .luminol-modal__loading {
        position: absolute;
        inset: -1.5rem;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: inherit;
        background: rgba(var(--luminol-background-rgb), 0.56);
        backdrop-filter: blur(3px);
    }

    .luminol-dialog__title,
    .luminol-dialog__content {
        display: flex;
        gap: 0.75rem;
        align-items: flex-start;
    }

    .luminol-dialog__title .ant-typography {
        margin: 0;
    }

    .luminol-dialog__content {
        display: block;
    }

    .luminol-dialog__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 2.5rem;
        height: 2.5rem;
        margin-right: 0.75rem;
        border-radius: 999px;
    }

    .luminol-dialog__icon--danger { color: #fb7185; background: rgba(244, 63, 94, 0.14); }
    .luminol-dialog__icon--warning { color: #fbbf24; background: rgba(245, 158, 11, 0.14); }
    .luminol-dialog__icon--success { color: #4ade80; background: rgba(34, 197, 94, 0.14); }
    .luminol-dialog__icon--info { color: var(--luminol-primary); background: rgba(var(--luminol-primary-rgb), 0.14); }

    .ant-spin-dot-item {
        background-color: var(--luminol-primary);
    }

    .ant-spin.luminol-page-spinner > .ant-spin-section {
        color: var(--luminol-primary);
    }

    .luminol-spinner {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 8rem;
        margin: 0;
    }

    .luminol-spinner-overlay {
        position: absolute;
        inset: 0;
        z-index: 40;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border-radius: inherit;
    }

    .luminol-spinner-overlay--fixed {
        position: fixed;
    }

    .luminol-spinner-overlay__label {
        margin: 1rem 0 0;
        color: var(--luminol-text-secondary);
    }

    .luminol-progress-bar {
        position: fixed;
        top: 0;
        right: 0;
        left: 0;
        z-index: 1100;
        height: 2px;
        line-height: 0;
        pointer-events: none;
        opacity: 0;
        transition: opacity 200ms ease;
    }

    .luminol-progress-bar--visible {
        opacity: 1;
    }

    .luminol-progress-bar .ant-progress,
    .luminol-progress-bar .ant-progress-body,
    .luminol-progress-bar .ant-progress-rail {
        display: block;
        width: 100%;
        height: 2px;
        line-height: 0;
    }

    .luminol-progress-bar .ant-progress-track {
        height: 2px;
        min-height: 0;
        transition: width 400ms cubic-bezier(0.22, 0.61, 0.36, 1);
    }

    .luminol-progress-bar:not(.luminol-progress-bar--visible) .ant-progress-track {
        transition: none;
    }

    .ant-btn.luminol-power-button {
        border: 0 !important;
        box-shadow: none !important;
        outline: none;
    }

    .ant-btn.luminol-power-button:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.5);
        outline-offset: 2px;
    }

    .ant-btn.luminol-power-button.ant-btn-default:not(:disabled) {
        background: var(--luminol-hover);
        color: var(--luminol-text);
    }

    .ant-btn.luminol-power-button.ant-btn-default:not(:disabled):hover {
        background: var(--luminol-border-subtle) !important;
        color: var(--luminol-text) !important;
    }

    .ant-btn.luminol-power-button:disabled {
        border: 0 !important;
    }

    html[data-luminol-mode='light'] {
        ::-webkit-scrollbar-thumb {
            -webkit-box-shadow: inset 0 0 0 1px #c4c4cc, inset 0 0 0 4px #d4d4dc;
        }

        .ant-btn.luminol-text-button,
        .luminol-modal .ant-btn-default,
        .luminol-dialog .ant-btn-default,
        .ant-btn.luminol-power-button.ant-btn-default:not(:disabled) {
            background: #ededf2 !important;
            color: #27272a !important;
        }

        .ant-btn.luminol-text-button:hover:not(:disabled),
        .luminol-modal .ant-btn-default:hover:not(:disabled),
        .luminol-dialog .ant-btn-default:hover:not(:disabled),
        .ant-btn.luminol-power-button.ant-btn-default:not(:disabled):hover {
            background: #e2e2ea !important;
            color: #09090b !important;
        }

        .ant-card,
        .ant-dropdown:not(.luminol-context-dropdown),
        .ant-popover .ant-popover-inner,
        .luminol-context-menu {
            background: var(--luminol-elevated) !important;
            border-color: var(--luminol-border) !important;
            box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1) !important;
        }

        .ant-modal .ant-modal-container {
            background: #ffffff !important;
            border-color: var(--luminol-border) !important;
            box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18) !important;
        }

        .ant-modal .ant-modal-footer {
            border-top-color: var(--luminol-border-subtle) !important;
        }

        .ant-modal-mask {
            background: rgba(15, 23, 42, 0.42);
        }
    }

    html[data-luminol-glass='on'] .ant-dropdown:not(.luminol-context-dropdown),
    html[data-luminol-glass='on'] .luminol-context-menu,
    html[data-luminol-glass='on'] .ant-select-dropdown,
    html[data-luminol-glass='on'] .ant-popover .ant-popover-inner {
        background: var(--luminol-glass-bg) !important;
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow) !important;
        -webkit-backdrop-filter: var(--luminol-glass-filter) !important;
        backdrop-filter: var(--luminol-glass-filter) !important;
    }

    html[data-luminol-glass='on'] .ant-dropdown .ant-dropdown-menu-item:hover,
    html[data-luminol-glass='on'] .luminol-context-menu [role='menuitem']:hover,
    html[data-luminol-glass='on'] .ant-select-dropdown .ant-select-item-option-active:not(.ant-select-item-option-disabled),
    html[data-luminol-glass='on'] .ant-select-dropdown .ant-select-item-option-selected:not(.ant-select-item-option-disabled) {
        background: var(--luminol-glass-hover) !important;
    }

    html[data-luminol-glass='on'] .ant-dropdown .ant-dropdown-menu-item-divider {
        background: var(--luminol-glass-divider) !important;
    }

    @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
        }
    }
`;
