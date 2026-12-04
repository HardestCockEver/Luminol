import React, { forwardRef, useEffect, useState } from 'react';
import { Button as AntButton } from 'antd';
import { Form } from 'formik';
import styled from 'styled-components/macro';
import FlashMessageRender from '@/components/FlashMessageRender';
import { Check, ChevronDown } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import DropdownMenu, { DropdownButtonRow } from '@/components/elements/DropdownMenu';
import i18n from '@/i18n';

type Props = React.DetailedHTMLProps<React.FormHTMLAttributes<HTMLFormElement>, HTMLFormElement> & {
    title?: string;
};

const AuthContainer = styled.div`
    display: flex;
    flex: 1;
    flex-direction: column;
    width: min(100%, 384px);
    margin: 0 auto;
`;

const AuthContent = styled.main`
    display: flex;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    padding: 88px 0 64px;
`;

const AuthHeader = styled.header`
    margin-bottom: 24px;
    text-align: center;

    h1 {
        margin: 12px 0 0;
        color: var(--luminol-text-secondary);
        font-size: 13px;
        font-weight: 400;
        line-height: 18px;
    }
`;

const Brand = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--luminol-text);
    font-size: 22px;
    font-weight: 500;
    line-height: 28px;
    letter-spacing: -0.5px;
`;

const BrandMark = styled.img`
    width: 28px;
    height: 28px;
    object-fit: contain;
`;

const LanguageSlot = styled.div`
    position: absolute;
    top: 20px;
    right: 24px;
    z-index: 10;

    @media (max-width: 640px) {
        top: 12px;
        right: 12px;
    }
`;

const LanguageButton = styled(AntButton)`
    display: inline-flex !important;
    align-items: center;
    gap: 4px;
    height: 32px;
    padding: 0 8px;
    color: var(--luminol-text-secondary) !important;
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    background: transparent !important;
    border: 1px solid transparent !important;
    border-radius: 6px !important;
    box-shadow: none !important;
    -webkit-tap-highlight-color: transparent;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text) !important;
        background: var(--luminol-hover) !important;
        border-color: var(--luminol-border) !important;
    }

    @media (max-width: 640px) {
        min-height: 40px;
    }
`;

const FormSurface = styled.div`
    color: var(--luminol-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;

    form.luminol-auth-form {
        display: flex !important;
        flex-direction: column;
        gap: 8px;
        width: 100%;
    }

    form.luminol-auth-form > * {
        margin: 0 !important;
    }

    .luminol-auth-flash {
        margin-bottom: 16px;
        font-size: 13px;
        line-height: 18px;
    }

    label {
        display: block;
        margin-bottom: 6px;
        color: var(--luminol-text) !important;
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
        text-transform: none;
    }

    .luminol-auth-field label {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
    }

    .ant-input,
    .ant-input-affix-wrapper {
        min-height: 32px;
        padding: 6px 12px;
        color: var(--luminol-text) !important;
        font-size: 13px;
        font-weight: 400;
        line-height: 18px;
        background: var(--luminol-control) !important;
        border: 1px solid var(--luminol-border) !important;
        border-radius: 8px !important;
        box-shadow: none !important;
    }

    .ant-input::placeholder {
        color: var(--luminol-text-muted);
    }

    .ant-input:hover,
    .ant-input-affix-wrapper:hover {
        border-color: #606060 !important;
    }

    .ant-input:focus,
    .ant-input-affix-wrapper-focused {
        border-color: #a3a3a3 !important;
        box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.08) !important;
    }

    .ant-input-affix-wrapper .ant-input {
        min-height: auto;
        padding: 0;
        background: transparent !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
    }

    .ant-input-password-icon {
        color: var(--luminol-text-muted) !important;
    }

    .ant-input-status-error,
    .ant-input-affix-wrapper-status-error {
        border-color: #e58b8b !important;
    }

    .input-help {
        margin: 6px 0 0;
        color: var(--luminol-text-secondary);
        font-size: 13px;
        line-height: 18px;
    }

    .input-help.error {
        color: #eaa0a0;
    }

    .luminol-auth-description,
    .luminol-auth-notice {
        color: var(--luminol-text-secondary);
        font-size: 13px;
        font-weight: 400;
        line-height: 18px;
        overflow-wrap: anywhere;
    }

    .luminol-auth-description {
        text-align: center;
        padding-bottom: 8px;
    }

    .luminol-auth-description strong {
        color: var(--luminol-text);
        font-weight: 500;
    }

    .ant-btn,
    .luminol-auth-social {
        height: 32px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
        box-shadow: none;
    }

    .ant-btn-primary:not(:disabled) {
        color: var(--luminol-on-primary);
        background: var(--luminol-primary);
        border-color: var(--luminol-primary);
        box-shadow: none;
    }

    .ant-btn-primary:not(:disabled):hover,
    .ant-btn-primary:not(:disabled):focus-visible {
        color: var(--luminol-on-primary);
        background: var(--luminol-primary-hover);
        border-color: var(--luminol-primary-hover);
    }

    .ant-btn-primary:not(:disabled):active {
        background: var(--luminol-primary-active);
        border-color: var(--luminol-primary-active);
    }

    .luminol-auth-social {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        padding: 6px 36px;
        color: var(--luminol-text);
        background: var(--luminol-control);
        border: 1px solid var(--luminol-border);
        cursor: pointer;
        transition: background 150ms ease, border-color 150ms ease;
    }

    .luminol-auth-social:hover:not(:disabled) {
        background: var(--luminol-hover);
        border-color: #606060;
    }

    .luminol-auth-social:disabled {
        opacity: 0.55;
        cursor: not-allowed;
    }

    .luminol-auth-social svg {
        position: absolute;
        left: 12px;
        width: 14px;
        height: 14px;
    }

    .luminol-auth-divider {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 8px 0 !important;
        color: var(--luminol-text-muted);
        font-size: 12px;
        line-height: 18px;
    }

    .luminol-auth-divider::before,
    .luminol-auth-divider::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--luminol-border);
    }

    .luminol-auth-forgot {
        line-height: 18px;
        text-align: right;
    }

    .luminol-auth-forgot a {
        display: inline-block;
        vertical-align: top;
    }

    .luminol-auth-back {
        padding-top: 4px;
        line-height: 18px;
        text-align: center;
    }

    a {
        color: var(--luminol-text-secondary);
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
        text-decoration: none;
    }

    a:hover {
        color: var(--luminol-text);
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    a:focus-visible,
    button:focus-visible {
        outline: 2px solid var(--luminol-text-secondary);
        outline-offset: 3px;
    }

    form.luminol-auth-form > div > span {
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
    }
`;

const Footer = styled.footer`
    padding: 0 0 30px;
    color: var(--luminol-text-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 18px;
    text-align: center;
`;

const languageOptions = [
    { code: 'en', short: 'EN', label: 'English' },
    { code: 'vi', short: 'VI', label: 'Tiếng Việt' },
] as const;

export default forwardRef<HTMLFormElement, Props>(({ title, children, ...props }, ref) => {
    const [language, setLanguage] = useState((i18n.language || 'en').slice(0, 2).toUpperCase());

    useEffect(() => {
        const handleLanguageChanged = (value: string) => setLanguage(value.slice(0, 2).toUpperCase());

        i18n.on('languageChanged', handleLanguageChanged);
        return () => i18n.off('languageChanged', handleLanguageChanged);
    }, []);

    return (
        <AuthContainer>
            <LanguageSlot>
                <DropdownMenu
                    renderToggle={(onClick) => (
                        <LanguageButton
                            type={'text'}
                            data-luminol-ripple='false'
                            aria-label={'Choose language'}
                            onClick={onClick}
                        >
                            {language}
                            <LuminolIcon icon={ChevronDown} size={14} reducedMotion={'always'} />
                        </LanguageButton>
                    )}
                >
                    {languageOptions.map((item) => {
                        const active = language === item.short;
                        return (
                            <DropdownButtonRow
                                key={item.code}
                                type={'button'}
                                role={'menuitemradio'}
                                aria-checked={active}
                                onClick={() => void i18n.changeLanguage(item.code)}
                            >
                                <span style={{ flex: 1 }}>{item.label}</span>
                                <span
                                    aria-hidden={'true'}
                                    style={{
                                        display: 'inline-flex',
                                        width: 14,
                                        height: 14,
                                        color: 'var(--luminol-primary)',
                                    }}
                                >
                                    {active && <LuminolIcon icon={Check} size={14} reducedMotion={'always'} />}
                                </span>
                            </DropdownButtonRow>
                        );
                    })}
                </DropdownMenu>
            </LanguageSlot>
            <AuthContent>
                <AuthHeader>
                    <Brand>
                        <BrandMark src={'/assets/svgs/pterodactyl.svg'} alt={''} />
                        <span>Luminol</span>
                    </Brand>
                    {title && <h1>{title}</h1>}
                </AuthHeader>
                <FormSurface>
                    <FlashMessageRender className={'luminol-auth-flash'} />
                    <Form {...props} ref={ref} className={'luminol-auth-form'}>
                        {children}
                    </Form>
                </FormSurface>
            </AuthContent>
            <Footer style={{ color: '#949494' }}>
                Luminol <span style={{ color: 'var(--luminol-text, #ffffff)', fontWeight: 500 }}>(Preview)</span>
            </Footer>
        </AuthContainer>
    );
});
