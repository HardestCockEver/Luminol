import { createGlobalStyle } from 'styled-components/macro';
import { backdropStyles, hexToRgb } from '@/components/luminol/LuminolTheme';
import colors from '@/assets/luminol-colors.json';
// Inter Variable (weight axis) with latin, latin-ext and vietnamese subsets, loaded per unicode-range.
import '@fontsource-variable/inter/wght.css';

const fontStack = "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";

export default createGlobalStyle`
    :root {
        --luminol-primary: ${colors.accent[500]};
        --luminol-primary-hover: ${colors.accent[400]};
        --luminol-primary-active: ${colors.accent[600]};
        --luminol-primary-light: ${colors.accent[300]};
        --luminol-primary-rgb: ${hexToRgb(colors.accent[500])};
        --luminol-on-primary: ${colors.onPrimary};
        --luminol-background: ${colors.background};
        --luminol-background-rgb: ${hexToRgb(colors.background)};
        --luminol-surface: ${colors.container};
        --luminol-elevated: ${colors.elevated};
        --luminol-control: ${colors.control};
        --luminol-hover: ${colors.hover};
        --luminol-border: ${colors.border};
        --luminol-text: ${colors.text};
        --luminol-text-secondary: ${colors.textSecondary};
        --luminol-text-muted: ${colors.textMuted};
        color-scheme: dark;
    }

    body,
    body[class] {
        margin: 0;
        min-width: 320px;
        background: var(--luminol-background);
        color: var(--luminol-text);
        font-family: ${fontStack};
        font-size: 16px;
        font-weight: 400;
        line-height: 24px;
        letter-spacing: normal;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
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

    textarea, select, input, button, button:focus, button:focus-visible {
        outline: none;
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
        -webkit-box-shadow: inset 0 0 0 1px hsl(211, 10%, 53%), inset 0 0 0 4px hsl(209deg 18% 30%);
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

    button:not([data-luminol-ripple='false']),
    [role='button'] {
        position: relative;
        overflow: hidden;
    }

    .ant-btn:not(:disabled):active {
        transform: scale(0.98);
    }

    .ant-btn-primary {
        box-shadow: 0 4px 16px rgba(var(--luminol-primary-rgb), 0.16);
    }

    .ant-card,
    .ant-modal .ant-modal-content,
    .ant-dropdown,
    .ant-popover .ant-popover-inner {
        border: 1px solid var(--luminol-border);
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32);
        backdrop-filter: blur(18px);
    }

    .ant-dropdown {
        overflow: hidden;
        padding: 6px;
        background: var(--luminol-elevated);
        backdrop-filter: none;
    }

    /*
     * Dropdown open/close motion. Ant Design's own motion is disabled (luminolDropdownProps) because
     * it keeps the popup hidden for several frames before animating. Instead the popup animates from
     * the first frame it is painted, and fades out on close where transition-behavior is supported.
     */
    .ant-dropdown {
        transform-origin: top right;
        transition: opacity 120ms ease-in, transform 120ms ease-in, display 120ms allow-discrete;
    }

    .ant-dropdown:not(.ant-dropdown-hidden) {
        animation: luminol-popup-in 190ms cubic-bezier(0.2, 0.9, 0.3, 1.15) both;
    }

    .ant-dropdown.ant-dropdown-hidden {
        opacity: 0;
        transform: translateY(-4px) scale(0.97);
    }

    .ant-select-dropdown:not(.ant-select-dropdown-hidden) {
        animation: luminol-fade-in 100ms ease-out;
    }

    @keyframes luminol-popup-in {
        from {
            opacity: 0;
            transform: translateY(-6px) scale(0.94);
        }
        to {
            opacity: 1;
            transform: none;
        }
    }

    @keyframes luminol-fade-in {
        from { opacity: 0.65; }
        to { opacity: 1; }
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

    /* Use the popup lifecycle for account-menu exit motion so display:none is applied only
     * after the fade finishes, including browsers without allow-discrete transitions. */
    .ant-dropdown.luminol-account-dropdown {
        animation: none;
        transition: none;
    }

    .ant-dropdown.luminol-account-motion-appear,
    .ant-dropdown.luminol-account-motion-enter {
        animation: luminol-popup-in 160ms cubic-bezier(0.2, 0.8, 0.3, 1) both;
    }

    .ant-dropdown.luminol-account-motion-leave {
        pointer-events: none;
        animation: luminol-popup-out 130ms ease-in both;
    }

    @keyframes luminol-popup-out {
        from { opacity: 1; transform: none; }
        to { opacity: 0; transform: translateY(-4px) scale(0.97); }
    }

    .ant-dropdown.luminol-account-dropdown {
        padding: 0;
        background: var(--luminol-elevated);
        border: 1px solid var(--luminol-border);
        border-radius: 16px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(var(--luminol-primary-rgb), 0.06),
            0 8px 28px rgba(var(--luminol-primary-rgb), 0.1);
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
        border-radius: 0.8rem;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42);
    }

    .luminol-language-dropdown .ant-dropdown-menu {
        background: transparent !important;
    }

    .luminol-language-dropdown .ant-dropdown-menu-item {
        color: var(--luminol-text);
        border-radius: 0.55rem;
    }

    .luminol-language-dropdown .ant-dropdown-menu-item:hover {
        background: var(--luminol-hover) !important;
    }

    .luminol-context-menu {
        min-width: 12rem;
        padding: 0.375rem;
        overflow: hidden;
        background: var(--luminol-elevated);
        border: 1px solid var(--luminol-border);
        border-radius: 14px;
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.32);
        backdrop-filter: blur(18px);
    }

    .ant-dropdown-menu {
        background: transparent !important;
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

    .ant-modal-mask {
        background: rgba(var(--luminol-background-rgb), 0.72);
        backdrop-filter: blur(5px);
    }

    .ant-modal .ant-modal-header,
    .ant-modal .ant-modal-footer {
        background: transparent;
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

    @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
        }
    }
`;
