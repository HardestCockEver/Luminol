import React, { forwardRef, useEffect, useState } from 'react';
import { Button as AntButton, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { Form } from 'formik';
import styled from 'styled-components/macro';
import FlashMessageRender from '@/components/FlashMessageRender';
import { ChevronDown } from 'lucide';
import { LuminolIcon, luminolDropdownProps } from '@/components/luminol/LuminolTheme';
import i18n from '@/i18n';

type Props = React.DetailedHTMLProps<React.FormHTMLAttributes<HTMLFormElement>, HTMLFormElement> & {
    title?: string;
};

const AuthContainer = styled.div`
    width: min(100%, 760px);
    margin: 0 auto;
`;

const AuthHeader = styled.header`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
`;

const Brand = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--luminol-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    letter-spacing: normal;
`;

const BrandMark = styled.img`
    width: 1.875rem;
    height: 1.875rem;
    object-fit: contain;
`;

const LanguageButton = styled(AntButton)`
    display: inline-flex !important;
    align-items: center;
    gap: 0.375rem;
    min-width: 5rem;
    height: 2.25rem;
    padding: 0 0.65rem;
    color: var(--luminol-text) !important;
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    background: var(--luminol-elevated) !important;
    border: 1px solid var(--luminol-border) !important;
    border-radius: 0.65rem !important;
    box-shadow: none !important;

    &:hover,
    &:focus-visible {
        color: var(--luminol-primary) !important;
        border-color: rgba(var(--luminol-primary-rgb), 0.75) !important;
        background: var(--luminol-hover) !important;
    }
`;

const FormSurface = styled.div`
    padding: clamp(1rem, 2.5vw, 1.5rem);
    color: var(--luminol-text);
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    background: var(--luminol-surface);
    border: 0;
    border-radius: 1.25rem;

    h2 {
        margin: 0 0 1rem;
        color: var(--luminol-text);
        font-size: 1.5rem;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: -0.02em;
    }

    form.luminol-auth-form {
        display: flex !important;
        flex-direction: column;
        gap: 0.625rem;
        width: 100%;
        font-size: 0.875rem;
    }

    form.luminol-auth-form > * {
        margin: 0 !important;
    }

    .luminol-auth-flash {
        margin-bottom: 0.75rem;
    }

    label {
        display: block;
        margin-bottom: 0.375rem;
        color: var(--luminol-text) !important;
        font-size: 0.875rem;
        font-weight: 500;
        text-transform: none;
    }

    .ant-input,
    .ant-input-affix-wrapper {
        min-height: 2.5rem;
        padding: 0.5rem 0.75rem;
        color: var(--luminol-text) !important;
        font-size: 14px;
        font-weight: 400;
        background: var(--luminol-control) !important;
        border-color: var(--luminol-border) !important;
        border-radius: 0.65rem !important;
        box-shadow: none !important;
    }

    .ant-input::placeholder {
        color: var(--luminol-text-muted);
    }

    .ant-input:hover,
    .ant-input-affix-wrapper:hover,
    .ant-input-affix-wrapper-focused {
        border-color: rgba(var(--luminol-primary-rgb), 0.75) !important;
    }

    .ant-input:focus,
    .ant-input-affix-wrapper-focused {
        border-color: var(--luminol-primary) !important;
        box-shadow: 0 0 0 3px rgba(var(--luminol-primary-rgb), 0.14) !important;
    }

    .ant-input-affix-wrapper .ant-input {
        min-height: auto;
        padding: 0;
        border: 0 !important;
    }

    .ant-input-password-icon {
        color: var(--luminol-text-muted) !important;
    }

    .input-help {
        margin: 0.375rem 0 0;
        color: var(--luminol-text-secondary);
        font-size: 0.75rem;
    }

    .input-help.error {
        color: #fb7185;
    }

    .luminol-auth-description {
        margin: 0;
        color: var(--luminol-text-secondary);
        font-size: 0.875rem;
        line-height: 1.5;
    }

    .luminol-auth-description strong {
        color: var(--luminol-text);
        font-weight: 600;
    }

    .ant-btn-lg {
        height: 2.5rem;
        border-radius: 0.65rem;
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
    }

    .ant-btn-primary:not(:disabled) {
        color: var(--luminol-on-primary);
        background: var(--luminol-primary);
        border-color: var(--luminol-primary);
        box-shadow: 0 4px 16px rgba(var(--luminol-primary-rgb), 0.16);
    }

    .ant-btn-primary:not(:disabled):hover,
    .ant-btn-primary:not(:disabled):focus-visible {
        background: var(--luminol-primary-hover);
        border-color: var(--luminol-primary-hover);
    }

    .ant-btn-primary:not(:disabled):active {
        background: var(--luminol-primary-active);
        border-color: var(--luminol-primary-active);
    }

    a {
        color: var(--luminol-primary);
        font-size: 13px;
        font-weight: 500;
        line-height: 18px;
    }

    form.luminol-auth-form > div > span {
        font-size: 13px;
        font-weight: 400;
        line-height: 18px;
    }

    a:hover {
        color: var(--luminol-primary-light);
    }

    @media (max-width: 640px) {
        padding: 1rem;
        border-radius: 1rem;
    }
`;

const Footer = styled.p`
    margin: 0.75rem 0 0;
    color: var(--luminol-text-muted);
    font-size: 0.6875rem;
    text-align: center;
`;

const languageItems: MenuProps['items'] = [
    {
        key: 'en',
        label: (
            <span className={'luminol-language-option'}>
                <span className={'luminol-language-flag'} aria-hidden={'true'}>
                    🇺🇸
                </span>
                <span>English</span>
            </span>
        ),
        onClick: () => void i18n.changeLanguage('en'),
    },
    {
        key: 'vi',
        label: (
            <span className={'luminol-language-option'}>
                <span className={'luminol-language-flag'} aria-hidden={'true'}>
                    🇻🇳
                </span>
                <span>Tiếng Việt</span>
            </span>
        ),
        onClick: () => void i18n.changeLanguage('vi'),
    },
];

export default forwardRef<HTMLFormElement, Props>(({ title, children, ...props }, ref) => {
    const [language, setLanguage] = useState((i18n.language || 'en').slice(0, 2).toUpperCase());

    useEffect(() => {
        const handleLanguageChanged = (value: string) => setLanguage(value.slice(0, 2).toUpperCase());

        i18n.on('languageChanged', handleLanguageChanged);
        return () => i18n.off('languageChanged', handleLanguageChanged);
    }, []);

    return (
        <AuthContainer>
            <AuthHeader>
                <Brand>
                    <BrandMark src={'/assets/svgs/pterodactyl.svg'} alt={'Pterodactyl'} />
                    <span>Luminol</span>
                </Brand>
                <Dropdown
                    {...luminolDropdownProps}
                    menu={{ items: languageItems }}
                    trigger={['click']}
                    placement={'bottomRight'}
                    classNames={{ root: 'luminol-language-dropdown' }}
                >
                    <LanguageButton type={'default'} data-luminol-ripple='true' aria-label={'Choose language'}>
                        <span className={'luminol-language-flag'} aria-hidden={'true'}>
                            {language === 'VI' ? '🇻🇳' : '🇺🇸'}
                        </span>
                        {language}
                        <LuminolIcon icon={ChevronDown} size={16} />
                    </LanguageButton>
                </Dropdown>
            </AuthHeader>
            <FormSurface>
                {title && <h2>{title}</h2>}
                <FlashMessageRender className={'luminol-auth-flash'} />
                <Form {...props} ref={ref} className={'luminol-auth-form'}>
                    {children}
                </Form>
            </FormSurface>
            <Footer>&copy; 2015 - {new Date().getFullYear()} Luminol</Footer>
        </AuthContainer>
    );
});
