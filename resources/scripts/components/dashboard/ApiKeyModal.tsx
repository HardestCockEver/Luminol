import React, { useContext } from 'react';
import { KeyRound } from 'lucide';
import styled from 'styled-components/macro';
import { Button } from '@/components/elements/button/index';
import asModal from '@/hoc/asModal';
import ModalContext from '@/context/ModalContext';
import CopyOnClick from '@/components/elements/CopyOnClick';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    apiKey: string;
}

const Header = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 14px;
    margin: 0 28px 14px 0;
    border-bottom: 1px solid var(--luminol-border-subtle, #1f1f1f);

    h3 {
        margin: 0;
        color: var(--luminol-text, #f0f0f0);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 3px 0 0;
        color: var(--luminol-text-muted, #9ca3af);
        font-size: 13px;
        line-height: 18px;
    }
`;

const HeaderIcon = styled.div`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 8px;
    background: rgba(var(--luminol-primary-rgb), 0.14);
    color: var(--luminol-primary);
`;

const KeyBox = styled.pre`
    margin: 0;
    padding: 10px 12px;
    overflow-x: auto;
    border-radius: 8px;
    background: var(--luminol-control, #161616);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    color: var(--luminol-text, #f0f0f0);
    font-family: var(--luminol-code-font);
    font-size: 12.5px;
    line-height: 1.5;
`;

const Footer = styled.div`
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const ApiKeyModal = ({ apiKey }: Props) => {
    const { dismiss } = useContext(ModalContext);

    return (
        <>
            <Header>
                <HeaderIcon>
                    <LuminolIcon icon={KeyRound} size={17} reducedMotion={'always'} />
                </HeaderIcon>
                <div>
                    <h3>Your API Key</h3>
                    <p>Store this secret key in a safe place — it will not be shown again.</p>
                </div>
            </Header>
            <KeyBox>
                <CopyOnClick text={apiKey}>
                    <code>{apiKey}</code>
                </CopyOnClick>
            </KeyBox>
            <Footer>
                <Button type={'button'} onClick={() => dismiss()}>
                    Close
                </Button>
            </Footer>
        </>
    );
};

ApiKeyModal.displayName = 'ApiKeyModal';

export default asModal<Props>({
    closeOnEscape: false,
    closeOnBackground: false,
})(ApiKeyModal);
