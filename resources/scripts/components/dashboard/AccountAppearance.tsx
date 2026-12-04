import { createContext, useContext } from 'react';
import { createGlobalStyle } from 'styled-components/macro';

// Context crosses React portals, unlike an account-page CSS ancestor. Shared dialogs opt in
// only when rendered by an account route, leaving server and dashboard dialogs unchanged.
export const AccountAppearanceContext = createContext(false);
export const useAccountAppearance = () => useContext(AccountAppearanceContext);

export const AccountOverlayStyles = createGlobalStyle`
    .luminol-account-overlay {
        font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    }

    .luminol-account-mask {
        background: rgba(0, 0, 0, 0.6) !important;
        -webkit-backdrop-filter: none !important;
        backdrop-filter: none !important;
    }

    html[data-luminol-mode='light'] .luminol-account-mask {
        background: rgba(15, 23, 42, 0.42) !important;
    }

    .luminol-account-overlay .ant-modal-container {
        padding: 20px;
        color: var(--luminol-text, #ededed);
        background: var(--luminol-elevated, #121212);
        border: 1px solid var(--luminol-border-subtle, #242424);
        border-radius: 12px;
        box-shadow: none;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
    }

    .luminol-account-overlay .ant-modal-header,
    .luminol-account-overlay .ant-modal-footer,
    .luminol-account-overlay .luminol-dialog-footer {
        background: transparent;
    }

    .luminol-account-overlay .ant-modal-header {
        margin-bottom: 16px;
    }

    .luminol-account-overlay .ant-modal-footer {
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid var(--luminol-border-subtle, #383838);
    }

    .luminol-account-overlay .luminol-dialog-footer {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        padding: 0;
    }

    .luminol-account-overlay .luminol-dialog-footer > * {
        margin: 0;
    }

    .luminol-account-overlay .ant-typography,
    .luminol-account-overlay .ant-btn,
    .luminol-account-overlay p,
    .luminol-account-overlay label,
    .luminol-account-overlay input {
        font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    }

    .luminol-account-overlay .luminol-dialog__title h4 {
        margin: 0 28px 5px 0;
        color: var(--luminol-text, #ededed);
        font-size: 16px;
        line-height: 24px;
    }

    .luminol-account-overlay .luminol-dialog__title .ant-typography-secondary,
    .luminol-account-overlay p,
    .luminol-account-overlay label {
        font-size: 13px;
        line-height: 20px;
    }

    .luminol-account-overlay .luminol-dialog__title .ant-typography-secondary {
        color: var(--luminol-text-secondary, #a3a3a3);
    }

    .luminol-account-overlay input.form-input {
        min-height: 38px;
        padding: 8px 12px;
        color: var(--luminol-text, #ededed);
        font-size: 13px;
        line-height: 20px;
        background: var(--luminol-control, #141414);
        border: 1px solid var(--luminol-border, #555555);
        border-radius: 8px;
        box-shadow: none;
    }

    .luminol-account-overlay input.form-input:focus {
        border-color: var(--luminol-primary);
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.22);
        outline-offset: 1px;
        box-shadow: none;
    }

    .luminol-account-overlay input.form-input:is(:autofill, :-webkit-autofill) {
        -webkit-text-fill-color: var(--luminol-text, #ededed);
        caret-color: var(--luminol-text, #ededed);
        box-shadow: inset 0 0 0 1000px var(--luminol-control, #141414);
    }

    .luminol-account-overlay .ant-btn {
        min-height: 34px;
        font-size: 13px;
        line-height: 18px;
        border-radius: 8px;
        box-shadow: none !important;
    }

    .luminol-account-overlay .ant-btn:not(.ant-btn-primary):not(.ant-btn-dangerous):not(.ant-btn-color-dangerous):not(:disabled) {
        color: var(--luminol-text, #ededed);
        background: var(--luminol-hover, #242424);
        border: 0 !important;
    }

    .luminol-account-overlay .ant-btn:not(.ant-btn-primary):not(.ant-btn-dangerous):not(.ant-btn-color-dangerous):not(:disabled):hover {
        background: var(--luminol-border-subtle, #303030);
        border: 0 !important;
    }

    .luminol-account-overlay .ant-btn-dangerous:not(:disabled),
    .luminol-account-overlay .ant-btn-color-dangerous:not(:disabled) {
        color: var(--luminol-danger-text, #fca5a5);
        background: var(--luminol-danger-bg, #322222);
        border: 0 !important;
    }

    .luminol-account-overlay .ant-modal-close {
        color: var(--luminol-text-muted, #b0b0b0);
        background: transparent !important;
        border: 0 !important;
    }

    .luminol-account-overlay pre {
        padding: 12px;
        font-size: 12px;
        line-height: 20px;
        color: var(--luminol-text, #ededed);
        background: var(--luminol-hover, #141414);
        border: 1px solid var(--luminol-border, #383838);
        border-radius: 8px;
    }
`;
